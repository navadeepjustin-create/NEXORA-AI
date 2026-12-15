"use client";

import {
  AlertCircle,
  ChevronDown,
  History,
  Mic,
  MicOff,
  Plus,
  RotateCcw,
  Send,
  Sparkles,
  Trash2,
  User,
} from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { CoachIcon } from "@/components/coaches/CoachIcon";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Input";
import type { CoachDefinition } from "@/lib/coaches/catalog";
import {
  createChatMessage,
  type StoredChatMessage,
} from "@/lib/coaches/history";
import type { CoachConversationRow, CoachMessageRow } from "@/types/database";

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult:
    | ((event: {
        resultIndex: number;
        results: {
          length: number;
          [idx: number]: { isFinal: boolean; [alt: number]: { transcript: string } };
        };
      }) => void)
    | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechCtor = new () => SpeechRecognitionLike;
const emptySubscribe = () => () => {};

function getSpeechCtor(): SpeechCtor | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechCtor;
    webkitSpeechRecognition?: SpeechCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

function mapDbMessage(row: CoachMessageRow): StoredChatMessage {
  return {
    id: row.id,
    role: row.role === "assistant" ? "assistant" : "user",
    content: row.content,
    createdAt: row.created_at,
  };
}

interface FailedMessageState {
  clientMessageId: string;
  text: string;
}

export function CoachConversation({
  coach,
  userId,
  workspaceContext,
  speechLang = "en-US",
  initialConversationId,
}: {
  coach: CoachDefinition;
  userId?: string;
  workspaceContext?: string;
  speechLang?: string;
  initialConversationId?: string;
}) {
  const [conversations, setConversations] = useState<CoachConversationRow[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(
    initialConversationId ?? null
  );
  const [messages, setMessages] = useState<StoredChatMessage[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(Boolean(userId));
  const [loadingMore, setLoadingMore] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);

  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastFailed, setLastFailed] = useState<FailedMessageState | null>(null);

  const speechSnapshot = useSyncExternalStore<boolean | null>(
    emptySubscribe,
    () => getSpeechCtor() !== null,
    () => null
  );
  const [speechDisabled, setSpeechDisabled] = useState(false);
  const speechSupported = speechDisabled ? false : speechSnapshot;
  const [listening, setListening] = useState(false);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const skipNextAutoScrollRef = useRef(false);

  // Load persisted conversations & initial messages from Supabase API
  useEffect(() => {
    if (!userId) {
      return;
    }

    let cancelled = false;

    async function loadInitialHistory() {
      try {
        const convRes = await fetch(
          `/api/coaches/conversations?coachSlug=${encodeURIComponent(coach.slug)}&limit=20`
        );
        if (!convRes.ok || cancelled) {
          if (!cancelled) setLoadingHistory(false);
          return;
        }
        const convData = (await convRes.json().catch(() => null)) as {
          conversations?: CoachConversationRow[];
        } | null;

        const list = convData?.conversations ?? [];
        if (cancelled) return;
        setConversations(list);

        const targetId =
          initialConversationId &&
          list.some((c) => c.id === initialConversationId)
            ? initialConversationId
            : list[0]?.id ?? null;

        setActiveConversationId(targetId);

        if (targetId) {
          const msgRes = await fetch(
            `/api/coaches/messages?conversationId=${encodeURIComponent(targetId)}&limit=30`
          );
          if (msgRes.ok && !cancelled) {
            const msgData = (await msgRes.json().catch(() => null)) as {
              messages?: CoachMessageRow[];
              hasMore?: boolean;
            } | null;
            setMessages((msgData?.messages ?? []).map(mapDbMessage));
            setHasMore(Boolean(msgData?.hasMore));
          }
        }
      } catch {
        // Silently degrade if offline; user can still start a chat
      } finally {
        if (!cancelled) {
          setLoadingHistory(false);
        }
      }
    }

    void loadInitialHistory();
    return () => {
      cancelled = true;
    };
  }, [coach.slug, userId, initialConversationId]);

  useEffect(() => {
    if (skipNextAutoScrollRef.current) {
      skipNextAutoScrollRef.current = false;
      return;
    }
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, sending]);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.abort();
      } catch {
        // Ignore abort cleanup
      }
    };
  }, []);

  function stopVoice() {
    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignore stop error
    }
    recognitionRef.current = null;
    setListening(false);
  }

  function toggleVoice() {
    if (listening) {
      stopVoice();
      return;
    }
    const Ctor = getSpeechCtor();
    if (!Ctor) {
      setSpeechDisabled(true);
      return;
    }

    try {
      const rec = new Ctor();
      rec.continuous = true;
      rec.interimResults = false;
      rec.lang = speechLang;

      rec.onresult = (event) => {
        let addition = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const r = event.results[i];
          if (r?.isFinal && r[0]?.transcript) {
            addition += `${r[0].transcript} `;
          }
        }
        if (addition.trim()) {
          setDraft((prev) =>
            prev.trimEnd()
              ? `${prev.trimEnd()} ${addition.trim()}`
              : addition.trim()
          );
        }
      };

      rec.onerror = () => setListening(false);
      rec.onend = () => {
        setListening(false);
        recognitionRef.current = null;
      };

      recognitionRef.current = rec;
      rec.start();
      setListening(true);
    } catch {
      setListening(false);
    }
  }

  async function selectConversation(conversationId: string) {
    if (conversationId === activeConversationId || sending) {
      setHistoryOpen(false);
      return;
    }

    setError(null);
    setLastFailed(null);
    setHistoryOpen(false);
    setActiveConversationId(conversationId);
    setLoadingHistory(true);

    try {
      const res = await fetch(
        `/api/coaches/messages?conversationId=${encodeURIComponent(conversationId)}&limit=30`
      );
      const data = (await res.json().catch(() => null)) as {
        messages?: CoachMessageRow[];
        hasMore?: boolean;
        error?: string;
      } | null;

      if (!res.ok) {
        setError(data?.error ?? "Could not load conversation messages.");
        setMessages([]);
        setHasMore(false);
        return;
      }

      setMessages((data?.messages ?? []).map(mapDbMessage));
      setHasMore(Boolean(data?.hasMore));
    } catch {
      setError("Network error while loading conversation history.");
    } finally {
      setLoadingHistory(false);
    }
  }

  async function loadEarlierMessages() {
    if (!activeConversationId || !hasMore || loadingMore || messages.length === 0) {
      return;
    }
    const oldest = messages[0];
    setLoadingMore(true);
    setError(null);

    try {
      const res = await fetch(
        `/api/coaches/messages?conversationId=${encodeURIComponent(
          activeConversationId
        )}&limit=30&before=${encodeURIComponent(oldest.createdAt)}`
      );
      const data = (await res.json().catch(() => null)) as {
        messages?: CoachMessageRow[];
        hasMore?: boolean;
      } | null;

      if (res.ok && data?.messages) {
        const older = data.messages.map(mapDbMessage);
        skipNextAutoScrollRef.current = true;
        setMessages((prev) => {
          const seen = new Set(prev.map((m) => m.id));
          const uniqueOlder = older.filter((m) => !seen.has(m.id));
          return [...uniqueOlder, ...prev];
        });
        setHasMore(Boolean(data.hasMore));
      }
    } catch {
      setError("Could not load earlier messages.");
    } finally {
      setLoadingMore(false);
    }
  }

  async function deleteConversation(conversationId: string) {
    setError(null);
    try {
      const res = await fetch(
        `/api/coaches/conversations?id=${encodeURIComponent(conversationId)}`,
        { method: "DELETE" }
      );
      if (!res.ok) {
        setError("Could not delete conversation.");
        return;
      }

      const remaining = conversations.filter((c) => c.id !== conversationId);
      setConversations(remaining);

      if (activeConversationId === conversationId) {
        setActiveConversationId(null);
        setMessages([]);
        setHasMore(false);
        setLastFailed(null);
      }
      window.dispatchEvent(new Event("nexora-activity-change"));
    } catch {
      setError("Network error while deleting conversation.");
    }
  }

  async function sendMessage(
    textToSend: string,
    retryState?: FailedMessageState
  ) {
    const trimmed = textToSend.trim();
    if (!trimmed || sending) return;

    stopVoice();
    setError(null);
    setLastFailed(null);

    let clientMessageId: string;
    let optimisticId: string;

    if (retryState) {
      clientMessageId = retryState.clientMessageId;
      optimisticId = retryState.clientMessageId;
    } else {
      const userMessage = createChatMessage("user", trimmed);
      clientMessageId = userMessage.id;
      optimisticId = userMessage.id;
      setMessages((prev) => [...prev, userMessage]);
      setDraft("");
    }

    setSending(true);

    try {
      const response = await fetch("/api/coaches/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          coachSlug: coach.slug,
          conversationId: activeConversationId ?? undefined,
          message: trimmed,
          clientMessageId,
          context: workspaceContext,
        }),
      });

      const payload = (await response.json().catch(() => null)) as {
        conversationId?: string;
        title?: string;
        reply?: string;
        userMessage?: CoachMessageRow | null;
        assistantMessage?: CoachMessageRow | null;
        error?: string;
      } | null;

      if (!response.ok || !payload?.reply) {
        setError(
          payload?.error ?? "Unable to reach your coach right now. Try again."
        );
        setLastFailed({ clientMessageId, text: trimmed });
        return;
      }

      const persistedConvId = payload.conversationId ?? activeConversationId;
      if (persistedConvId) {
        setActiveConversationId(persistedConvId);
        const nowIso = new Date().toISOString();
        setConversations((prev) => {
          const existing = prev.find((c) => c.id === persistedConvId);
          const nextRow: CoachConversationRow = existing
            ? {
                ...existing,
                title: payload.title ?? existing.title,
                updated_at: nowIso,
              }
            : {
                id: persistedConvId,
                user_id: userId ?? "",
                coach_type: coach.slug,
                title: payload.title ?? trimmed.slice(0, 54),
                created_at: nowIso,
                updated_at: nowIso,
                archived: false,
              };
          return [nextRow, ...prev.filter((c) => c.id !== persistedConvId)];
        });
      }

      const persistedUser = payload.userMessage
        ? mapDbMessage(payload.userMessage)
        : null;
      const assistantMessage = payload.assistantMessage
        ? mapDbMessage(payload.assistantMessage)
        : createChatMessage("assistant", payload.reply);

      setMessages((prev) => {
        const replaced = persistedUser
          ? prev.map((m) => (m.id === optimisticId ? persistedUser : m))
          : prev;
        if (replaced.some((m) => m.id === assistantMessage.id)) {
          return replaced;
        }
        return [...replaced, assistantMessage];
      });

      window.dispatchEvent(new Event("nexora-activity-change"));
    } catch {
      setError("Network error while contacting NEXORA AI. Please try again.");
      setLastFailed({ clientMessageId, text: trimmed });
    } finally {
      setSending(false);
    }
  }

  function handleNewConversation() {
    stopVoice();
    setError(null);
    setLastFailed(null);
    setActiveConversationId(null);
    setMessages([]);
    setHasMore(false);
    setHistoryOpen(false);
  }

  const activeTitle =
    conversations.find((c) => c.id === activeConversationId)?.title ?? null;

  return (
    <section
      aria-label={`${coach.name} conversation`}
      className="nexora-card flex h-[580px] flex-col overflow-hidden"
    >
      <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] px-4 py-3.5 sm:px-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--accent)]">
            <CoachIcon slug={coach.slug} className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <h2 className="truncate font-display text-sm font-bold text-[var(--text)]">
              {coach.name} Chat
            </h2>
            <p className="truncate text-[11px] text-[var(--text-muted)]">
              {activeTitle ?? "Synced with your NEXORA account"}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {conversations.length > 0 && (
            <button
              type="button"
              onClick={() => setHistoryOpen((prev) => !prev)}
              aria-expanded={historyOpen}
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-muted)] transition hover:border-[var(--border-hover)] hover:text-[var(--text)]"
            >
              <History className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">History</span>
              <span className="text-[11px] text-[var(--accent)]">
                ({conversations.length})
              </span>
              <ChevronDown className="h-3 w-3" aria-hidden="true" />
            </button>
          )}

          <Button
            variant="ghost"
            size="sm"
            onClick={handleNewConversation}
            disabled={!activeConversationId && messages.length === 0 && !sending}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            New chat
          </Button>
        </div>
      </div>

      {historyOpen && conversations.length > 0 && (
        <div className="max-h-44 space-y-1 overflow-y-auto border-b border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-2.5">
          <p className="px-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)]">
            Saved conversations
          </p>
          {conversations.map((conv) => {
            const isCurrent = conv.id === activeConversationId;
            return (
              <div
                key={conv.id}
                className={`flex items-center justify-between gap-2 rounded-xl border px-2.5 py-1.5 text-xs ${
                  isCurrent
                    ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text)]"
                    : "border-transparent hover:border-[var(--border)] hover:bg-[var(--surface)]"
                }`}
              >
                <button
                  type="button"
                  onClick={() => void selectConversation(conv.id)}
                  className="min-w-0 flex-1 truncate text-left font-medium"
                >
                  {conv.title}
                </button>
                <button
                  type="button"
                  onClick={() => void deleteConversation(conv.id)}
                  aria-label={`Delete conversation ${conv.title}`}
                  className="rounded-lg p-1 text-[var(--text-muted)] transition hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      <div
        ref={scrollRef}
        className="flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:px-5"
      >
        {hasMore && (
          <div className="flex justify-center">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              loading={loadingMore}
              onClick={() => void loadEarlierMessages()}
            >
              Load earlier messages
            </Button>
          </div>
        )}

        {loadingHistory ? (
          <div className="space-y-3 py-4">
            <div className="h-12 w-3/4 animate-pulse rounded-2xl bg-[var(--bg-elevated)]" />
            <div className="ml-auto h-10 w-2/3 animate-pulse rounded-2xl bg-[var(--bg-elevated)]" />
          </div>
        ) : messages.length === 0 ? (
          <div className="space-y-4 py-4">
            <div className="flex items-start gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--accent)]">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="rounded-2xl rounded-tl-sm border border-[var(--border)] bg-[var(--bg-elevated)] px-4 py-3 text-sm text-[var(--text)]">
                Ask me anything about <strong>{coach.name.toLowerCase()}</strong>{" "}
                or pick a suggested starter below.
              </div>
            </div>

            <div className="space-y-2 pl-11">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)]">
                Suggested prompts
              </p>
              <div className="flex flex-col gap-2">
                {coach.suggestedPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendMessage(prompt)}
                    className="rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-left text-xs font-medium text-[var(--text)] transition hover:border-[var(--border-hover)] hover:bg-[var(--surface-hover)]"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex items-start gap-2.5 ${
                msg.role === "user" ? "flex-row-reverse" : ""
              }`}
            >
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${
                  msg.role === "user"
                    ? "border-[var(--badge-border)] bg-[var(--badge-bg)] text-[var(--badge-text)]"
                    : "border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--accent)]"
                }`}
              >
                {msg.role === "user" ? (
                  <User className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <CoachIcon slug={coach.slug} className="h-3.5 w-3.5" />
                )}
              </span>

              <div
                className={`max-w-[85%] whitespace-pre-line rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                  msg.role === "user"
                    ? "rounded-tr-sm border border-[var(--badge-border)] bg-[var(--accent-soft)] text-[var(--text)]"
                    : "rounded-tl-sm border border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text)]"
                }`}
              >
                {msg.content}
              </div>
            </div>
          ))
        )}

        {sending && (
          <div className="flex items-start gap-2.5">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--accent)]">
              <CoachIcon slug={coach.slug} className="h-3.5 w-3.5" />
            </span>
            <div
              aria-label="Coach is typing"
              className="flex items-center gap-1.5 rounded-2xl rounded-tl-sm border border-[var(--border)] bg-[var(--bg-elevated)] px-4 py-3"
            >
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[var(--accent)] [animation-delay:-0.2s]" />
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[var(--accent)]/70 [animation-delay:-0.1s]" />
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[var(--accent)]/40" />
            </div>
          </div>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="mx-4 mb-2 flex items-center justify-between gap-2 rounded-xl border border-[var(--danger)]/40 bg-[var(--danger-soft)] px-3 py-2 text-xs"
        >
          <span className="flex items-center gap-1.5">
            <AlertCircle
              className="h-3.5 w-3.5 text-[var(--danger)]"
              aria-hidden="true"
            />
            {error}
          </span>
          {lastFailed && (
            <button
              type="button"
              onClick={() => void sendMessage(lastFailed.text, lastFailed)}
              className="inline-flex items-center gap-1 rounded-lg bg-[var(--danger)] px-2.5 py-1 font-semibold text-white"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              Retry
            </button>
          )}
        </div>
      )}

      <div className="border-t border-[var(--border)] bg-[var(--bg-elevated)] p-3 sm:p-4">
        <div className="flex items-end gap-2">
          <Textarea
            rows={2}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void sendMessage(draft);
              }
            }}
            placeholder={`Message ${coach.name}... (Enter to send)`}
            disabled={sending}
            className="min-h-[46px] resize-none py-2.5"
          />

          {speechSupported === true && (
            <button
              type="button"
              onClick={toggleVoice}
              aria-pressed={listening}
              aria-label={listening ? "Stop voice input" : "Start voice input"}
              className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition ${
                listening
                  ? "border-[var(--danger)] bg-[var(--danger-soft)] text-[var(--danger)]"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:border-[var(--border-hover)] hover:text-[var(--text)]"
              }`}
            >
              {listening ? (
                <MicOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Mic className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          )}

          <Button
            variant="primary"
            size="md"
            onClick={() => void sendMessage(draft)}
            disabled={sending || draft.trim().length === 0}
            aria-label="Send message"
            className="h-11 shrink-0 px-4"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>

        {speechSupported === false && (
          <p className="mt-1.5 text-[11px] text-[var(--text-muted)]">
            Voice input unavailable in this browser; keyboard input works
            everywhere.
          </p>
        )}
      </div>
    </section>
  );
}
