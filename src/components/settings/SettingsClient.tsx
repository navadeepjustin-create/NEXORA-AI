"use client";

import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  Globe,
  KeyRound,
  MessageSquare,
  Save,
  ShieldCheck,
  Trash2,
  User as UserIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Dropdown, Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import { getCoachBySlug } from "@/lib/coaches/catalog";
import { clearAllUserLocalData } from "@/lib/coaches/history";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type { CoachConversationRow } from "@/types/database";

type ThemeSetting = "system" | "dark" | "light";

interface SettingsClientProps {
  email: string;
  userId: string;
  initialDisplayName?: string;
  initialTheme?: ThemeSetting;
  initialLanguage?: string;
  initialPreferences?: Record<string, unknown>;
  initialConversations?: Pick<
    CoachConversationRow,
    "id" | "coach_type" | "title" | "updated_at" | "archived"
  >[];
  sessionCount: number;
  savedItemCount?: number;
  googleEnabled: boolean;
}

const LANGUAGE_OPTIONS = [
  { value: "en", label: "English (en)" },
  { value: "es", label: "Español (es)" },
  { value: "fr", label: "Français (fr)" },
  { value: "de", label: "Deutsch (de)" },
  { value: "ja", label: "日本語 (ja)" },
];

export function SettingsClient({
  email,
  userId,
  initialDisplayName = "",
  initialTheme = "system",
  initialLanguage = "en",
  initialPreferences = {},
  initialConversations = [],
  sessionCount,
  savedItemCount = 0,
  googleEnabled,
}: SettingsClientProps) {
  const router = useRouter();
  const { pushToast } = useToast();

  const [displayName, setDisplayName] = useState(initialDisplayName);
  const [themeSetting, setThemeSetting] = useState<ThemeSetting>(initialTheme);
  const [language, setLanguage] = useState(initialLanguage);
  const [compactTips, setCompactTips] = useState(
    Boolean(initialPreferences?.compactTips)
  );
  const [savingPreferences, setSavingPreferences] = useState(false);

  const [conversations, setConversations] = useState(initialConversations);
  const [busyConvId, setBusyConvId] = useState<string | null>(null);

  const [newPassword, setNewPassword] = useState("");
  const [updatingPassword, setUpdatingPassword] = useState(false);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deletedSuccess, setDeletedSuccess] = useState(false);
  const [remainingSessions, setRemainingSessions] = useState(sessionCount);
  const [remainingSavedItems, setRemainingSavedItems] =
    useState(savedItemCount);

  function applyBrowserTheme(nextTheme: ThemeSetting) {
    if (typeof document === "undefined") return;
    if (nextTheme === "system") {
      document.documentElement.removeAttribute("data-theme");
      try {
        localStorage.removeItem("ai-coach-theme");
      } catch {
        // Ignore storage error
      }
    } else {
      document.documentElement.setAttribute("data-theme", nextTheme);
      try {
        localStorage.setItem("ai-coach-theme", nextTheme);
      } catch {
        // Ignore storage error
      }
    }
    window.dispatchEvent(new Event("ai-coach-theme-change"));
  }

  async function handleSavePreferences(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSavingPreferences(true);

    try {
      const res = await fetch("/api/preferences", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(displayName.trim() ? { displayName: displayName.trim() } : {}),
          theme: themeSetting,
          language,
          preferences: {
            ...initialPreferences,
            compactTips,
          },
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        error?: string;
      } | null;

      if (!res.ok) {
        pushToast(data?.error ?? "Unable to save preferences right now.", "error");
        return;
      }

      applyBrowserTheme(themeSetting);
      pushToast("Profile and preferences saved.", "success");
      router.refresh();
    } catch {
      pushToast("Network error while saving preferences.", "error");
    } finally {
      setSavingPreferences(false);
    }
  }

  async function handleArchiveConversation(conversationId: string) {
    setBusyConvId(conversationId);
    try {
      const res = await fetch("/api/coaches/conversations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conversationId, archived: true }),
      });
      if (!res.ok) {
        pushToast("Could not archive conversation.", "error");
        return;
      }
      setConversations((prev) => prev.filter((c) => c.id !== conversationId));
      pushToast("Conversation archived.", "success");
      router.refresh();
    } catch {
      pushToast("Network error while archiving conversation.", "error");
    } finally {
      setBusyConvId(null);
    }
  }

  async function handleDeleteConversation(conversationId: string) {
    setBusyConvId(conversationId);
    try {
      const res = await fetch(
        `/api/coaches/conversations?id=${encodeURIComponent(conversationId)}`,
        { method: "DELETE" }
      );
      if (!res.ok) {
        pushToast("Could not delete conversation.", "error");
        return;
      }
      setConversations((prev) => prev.filter((c) => c.id !== conversationId));
      pushToast("Conversation deleted.", "success");
      router.refresh();
    } catch {
      pushToast("Network error while deleting conversation.", "error");
    } finally {
      setBusyConvId(null);
    }
  }

  async function handlePasswordUpdate(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (newPassword.length < 6) {
      pushToast("Password must be at least 6 characters.", "error");
      return;
    }

    setUpdatingPassword(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error: updateErr } = await supabase.auth.updateUser({
        password: newPassword,
      });
      if (updateErr) {
        pushToast(updateErr.message, "error");
        return;
      }
      setNewPassword("");
      pushToast("Password updated successfully.", "success");
    } catch {
      pushToast("Unable to update password right now.", "error");
    } finally {
      setUpdatingPassword(false);
    }
  }

  async function handleDeleteAllData() {
    if (confirmText.trim().toUpperCase() !== "DELETE") {
      setError('Type "DELETE" to confirm permanent deletion.');
      return;
    }

    setError(null);
    setDeleting(true);

    try {
      const response = await fetch("/api/user/data", {
        method: "DELETE",
      });
      const payload = (await response.json().catch(() => null)) as {
        error?: string;
      } | null;

      if (!response.ok) {
        setError(payload?.error ?? "Unable to delete your data right now.");
        return;
      }

      clearAllUserLocalData(userId);
      setDeletedSuccess(true);
      setDialogOpen(false);
      setConfirmText("");
      setRemainingSessions(0);
      setRemainingSavedItems(0);
      setConversations([]);
      pushToast(
        "All interviews, coach conversations, progress, saved items, and local history deleted.",
        "success"
      );
      router.refresh();
    } catch {
      setError("Network error while deleting your data. Please try again.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Profile & Account Summary */}
      <section className="nexora-card space-y-4 p-6">
        <div className="flex items-center gap-2">
          <UserIcon className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
          <h2 className="font-display text-lg font-bold">Profile</h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4">
            <p className="text-xs font-medium text-[var(--text-muted)]">
              Signed-in email
            </p>
            <p className="mt-1 truncate text-sm font-semibold">{email}</p>
          </div>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4">
            <p className="text-xs font-medium text-[var(--text-muted)]">
              Interview sessions
            </p>
            <p className="mt-1 font-mono text-sm font-semibold tabular-nums text-[var(--text)]">
              {remainingSessions}
            </p>
          </div>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4">
            <p className="text-xs font-medium text-[var(--text-muted)]">
              Coach chats
            </p>
            <p className="mt-1 font-mono text-sm font-semibold tabular-nums text-[var(--text)]">
              {conversations.length}
            </p>
          </div>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4">
            <p className="text-xs font-medium text-[var(--text-muted)]">
              Saved resources
            </p>
            <p className="mt-1 font-mono text-sm font-semibold tabular-nums text-[var(--text)]">
              {remainingSavedItems}
            </p>
          </div>
        </div>
      </section>

      {/* Profile Name, Theme & Language Preferences */}
      <section className="nexora-card space-y-5 p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Globe className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
            <div>
              <h2 className="font-display text-lg font-bold">
                Preferences &amp; Appearance
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Display name, theme mode, language, and coaching workspace defaults
              </p>
            </div>
          </div>
          <ThemeToggle />
        </div>

        <form onSubmit={handleSavePreferences} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <label
                htmlFor="settings-display-name"
                className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]"
              >
                Display Name
              </label>
              <Input
                id="settings-display-name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="How should NEXORA greet you?"
                maxLength={80}
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="settings-theme"
                className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]"
              >
                Theme Mode
              </label>
              <Dropdown
                id="settings-theme"
                value={themeSetting}
                onChange={(e) =>
                  setThemeSetting(e.target.value as ThemeSetting)
                }
              >
                <option value="system">System (Auto)</option>
                <option value="dark">Obsidian Dark</option>
                <option value="light">Light Mode</option>
              </Dropdown>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="settings-language"
                className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]"
              >
                Preferred Language
              </label>
              <Dropdown
                id="settings-language"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
              >
                {LANGUAGE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </Dropdown>
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 text-sm text-[var(--text)]">
            <input
              type="checkbox"
              checked={compactTips}
              onChange={(e) => setCompactTips(e.target.checked)}
              className="h-4 w-4 rounded accent-[var(--accent)]"
            />
            <span>
              Prefer concise, bullet-first AI coaching responses when available
            </span>
          </label>

          <Button
            type="submit"
            variant="secondary"
            loading={savingPreferences}
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            Save preferences
          </Button>
        </form>
      </section>

      {/* Conversation Management */}
      <section className="nexora-card space-y-4 p-6">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MessageSquare
              className="h-4 w-4 text-[var(--accent)]"
              aria-hidden="true"
            />
            <div>
              <h2 className="font-display text-lg font-bold">
                Conversation Management
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Archive or delete saved AI coach threads synced across devices
              </p>
            </div>
          </div>
          <span className="font-mono text-xs text-[var(--text-muted)]">
            {conversations.length} active
          </span>
        </div>

        {conversations.length === 0 ? (
          <p className="rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4 text-xs text-[var(--text-muted)]">
            No active AI coach conversations stored.
          </p>
        ) : (
          <div className="divide-y divide-[var(--border)] rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)]">
            {conversations.map((conv) => {
              const coachDef = getCoachBySlug(conv.coach_type);
              const busy = busyConvId === conv.id;
              return (
                <div
                  key={conv.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-[var(--text)]">
                      {conv.title}
                    </p>
                    <p className="text-xs text-[var(--text-muted)]">
                      {coachDef?.name ?? conv.coach_type} · Updated{" "}
                      {new Date(conv.updated_at).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={busy}
                      onClick={() => void handleArchiveConversation(conv.id)}
                    >
                      <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                      Archive
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={busy}
                      onClick={() => void handleDeleteConversation(conv.id)}
                      className="text-[var(--danger)] hover:bg-[var(--danger-soft)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Delete
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Authentication & Password */}
      <section className="nexora-card space-y-4 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
            <div>
              <h2 className="font-display text-lg font-bold">
                Authentication &amp; Security
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Email/password authentication active · Google OAuth{" "}
                {googleEnabled ? "enabled" : "disabled"}
              </p>
            </div>
          </div>
        </div>

        <form
          onSubmit={handlePasswordUpdate}
          className="flex flex-col gap-3 rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] p-4 sm:flex-row sm:items-end"
        >
          <div className="flex-1 space-y-1.5">
            <label
              htmlFor="new-password-input"
              className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]"
            >
              <KeyRound className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
              Set or update password
            </label>
            <Input
              id="new-password-input"
              type="password"
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New password (min 6 characters)"
            />
          </div>
          <Button
            type="submit"
            variant="secondary"
            loading={updatingPassword}
            disabled={newPassword.length < 6}
          >
            Update Password
          </Button>
        </form>
      </section>

      {/* Privacy & Data Deletion */}
      <section className="nexora-card space-y-4 border-[var(--danger)]/40 p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--danger-soft)] text-[var(--danger)]">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h2 className="font-display text-lg font-bold">
              Privacy &amp; Delete my data
            </h2>
            <p className="text-sm text-[var(--text-muted)]">
              Permanently erase all stored interview sessions, answers, AI
              coach conversations, progress milestones, saved library items, and
              browser cache. Your authentication account stays active, and this
              action cannot be undone.
            </p>
          </div>
        </div>

        {deletedSuccess && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-xl border border-[var(--success)]/40 bg-[var(--success-soft)] px-4 py-3 text-sm"
          >
            <CheckCircle2
              className="h-4 w-4 shrink-0 text-[var(--success)]"
              aria-hidden="true"
            />
            <span>
              All your interview sessions, coach chats, progress, saved
              resources, and local cache have been permanently deleted.
            </span>
          </div>
        )}

        <Button
          variant="danger"
          onClick={() => {
            setDialogOpen(true);
            setDeletedSuccess(false);
            setError(null);
          }}
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
          Delete my data
        </Button>
      </section>

      <Dialog
        open={dialogOpen}
        onClose={() => {
          if (!deleting) {
            setDialogOpen(false);
            setConfirmText("");
            setError(null);
          }
        }}
        title="Delete all personal coaching data?"
        description="This permanently deletes all interview sessions, answers, AI coach conversations, messages, progress, saved items, and local cache while keeping your login account active."
      >
        <div className="space-y-4">
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-[var(--danger)]/40 bg-[var(--danger-soft)] px-3 py-2 text-xs"
            >
              {error}
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="delete-confirm-input"
              className="block text-xs font-semibold text-[var(--text)]"
            >
              Type <span className="font-mono text-[var(--danger)]">DELETE</span>{" "}
              to confirm:
            </label>
            <Input
              id="delete-confirm-input"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder="DELETE"
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={deleting}
              onClick={() => {
                setDialogOpen(false);
                setConfirmText("");
                setError(null);
              }}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              size="sm"
              loading={deleting}
              disabled={confirmText.trim().toUpperCase() !== "DELETE"}
              onClick={handleDeleteAllData}
            >
              Permanently delete
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
