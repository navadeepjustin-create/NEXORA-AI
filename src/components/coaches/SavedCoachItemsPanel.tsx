"use client";

import { Bookmark, BookmarkCheck, ChevronDown, ChevronUp, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import type { CoachSlug } from "@/lib/coaches/catalog";
import { saveCoachItemToDb } from "@/lib/coaches/persistence";
import type { SavedItemRow } from "@/types/database";

export function SaveCoachItemButton({
  coachSlug,
  itemType,
  title,
  content,
  label = "Save to library",
}: {
  coachSlug: CoachSlug;
  itemType: string;
  title: string;
  content: unknown;
  label?: string;
}) {
  const { pushToast } = useToast();
  const [saving, setSaving] = useState(false);
  const [savedKey, setSavedKey] = useState<string | null>(null);
  const currentKey = `${itemType}:${title}`;
  const isSaved = savedKey === currentKey;

  async function handleSave() {
    if (saving || !title.trim()) return;
    setSaving(true);

    const payloadContent =
      content !== null && typeof content === "object" && !Array.isArray(content)
        ? (content as Record<string, unknown>)
        : { data: content };

    const result = await saveCoachItemToDb({
      coachSlug,
      itemType,
      title: title.trim().slice(0, 160),
      content: payloadContent,
    });

    setSaving(false);

    if (result.error) {
      pushToast(result.error, "error");
      return;
    }

    setSavedKey(currentKey);
    pushToast("Saved to your library", "success");
  }

  return (
    <Button
      type="button"
      variant={isSaved ? "secondary" : "ghost"}
      size="sm"
      loading={saving}
      onClick={() => void handleSave()}
    >
      {isSaved ? (
        <BookmarkCheck className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
      ) : (
        <Bookmark className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
      )}
      {isSaved ? "Saved" : label}
    </Button>
  );
}

function summarizeContent(content: Record<string, unknown>): string {
  const candidates = [
    content.summary,
    content.overview,
    content.safetyNote,
    content.coachNote,
    content.takeaway,
    content.prompt,
  ];
  for (const val of candidates) {
    if (typeof val === "string" && val.trim()) {
      return val.trim();
    }
  }
  const keys = Object.keys(content);
  return keys.length > 0 ? `Includes: ${keys.slice(0, 4).join(", ")}` : "Saved resource";
}

export function SavedCoachItemsPanel({
  coachSlug,
  userId,
}: {
  coachSlug: CoachSlug;
  userId?: string;
}) {
  const { pushToast } = useToast();
  const [items, setItems] = useState<SavedItemRow[]>([]);
  const [loading, setLoading] = useState(Boolean(userId));
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;

    async function fetchSaved() {
      try {
        const res = await fetch(
          `/api/coaches/saved?coachSlug=${encodeURIComponent(coachSlug)}&limit=10`
        );
        if (!res.ok || cancelled) return;
        const data = (await res.json().catch(() => null)) as {
          items?: SavedItemRow[];
        } | null;
        if (!cancelled) {
          setItems(data?.items ?? []);
        }
      } catch {
        // Ignore non-fatal fetch error
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void fetchSaved();

    function onSavedChange(event: Event) {
      const detail = (event as CustomEvent<{ coachSlug?: string }>).detail;
      if (!detail?.coachSlug || detail.coachSlug === coachSlug) {
        void fetchSaved();
      }
    }

    window.addEventListener("nexora-saved-items-change", onSavedChange);
    return () => {
      cancelled = true;
      window.removeEventListener("nexora-saved-items-change", onSavedChange);
    };
  }, [coachSlug, userId]);

  async function deleteItem(id: string) {
    try {
      const res = await fetch(
        `/api/coaches/saved?id=${encodeURIComponent(id)}`,
        { method: "DELETE" }
      );
      if (!res.ok) {
        pushToast("Could not remove saved item.", "error");
        return;
      }
      setItems((prev) => prev.filter((item) => item.id !== id));
      window.dispatchEvent(new Event("nexora-activity-change"));
    } catch {
      pushToast("Network error while removing item.", "error");
    }
  }

  if (!userId || (loading && items.length === 0)) {
    return null;
  }

  if (items.length === 0) {
    return null;
  }

  return (
    <section
      aria-label="Saved library items"
      className="nexora-card space-y-3 p-5"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <BookmarkCheck className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
          <h3 className="font-display text-sm font-bold text-[var(--text)]">
            Saved in Your Library
          </h3>
        </div>
        <span className="text-xs text-[var(--text-muted)]">
          {items.length} saved
        </span>
      </div>

      <div className="space-y-2">
        {items.map((item) => {
          const isExpanded = expandedId === item.id;
          return (
            <div
              key={item.id}
              className="rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] p-3"
            >
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setExpandedId(isExpanded ? null : item.id)}
                  className="flex min-w-0 flex-1 items-center justify-between gap-2 text-left"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[var(--text)]">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      {item.item_type.replace(/_/g, " ")} ·{" "}
                      {new Date(item.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  {isExpanded ? (
                    <ChevronUp className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                  ) : (
                    <ChevronDown className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => void deleteItem(item.id)}
                  aria-label={`Remove ${item.title}`}
                  className="rounded-lg p-1.5 text-[var(--text-muted)] transition hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>

              {isExpanded && (
                <div className="mt-2.5 border-t border-[var(--border)] pt-2.5 text-xs text-[var(--text-muted)]">
                  <p className="mb-2 text-[var(--text)]">
                    {summarizeContent(item.content)}
                  </p>
                  <pre className="max-h-48 overflow-auto rounded-lg bg-[var(--bg)] p-2.5 font-mono text-[11px] text-[var(--text-muted)]">
                    {JSON.stringify(item.content, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
