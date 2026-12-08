"use client";

import { AlertTriangle, CheckCircle2, Loader2, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ThemeToggle } from "@/components/theme/ThemeToggle";

interface SettingsClientProps {
  email: string;
  sessionCount: number;
}

export function SettingsClient({ email, sessionCount }: SettingsClientProps) {
  const router = useRouter();
  const [showConfirm, setShowConfirm] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deletedSuccess, setDeletedSuccess] = useState(false);
  const [remainingSessions, setRemainingSessions] = useState(sessionCount);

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

      setDeletedSuccess(true);
      setShowConfirm(false);
      setConfirmText("");
      setRemainingSessions(0);
      router.refresh();
    } catch {
      setError("Network error while deleting your data. Please try again.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <section className="coach-card space-y-4 p-6">
        <h2 className="font-display text-lg font-bold">Account</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4">
            <p className="text-xs font-medium text-[var(--text-muted)]">
              Signed-in email
            </p>
            <p className="mt-1 truncate text-sm font-semibold">{email}</p>
          </div>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4">
            <p className="text-xs font-medium text-[var(--text-muted)]">
              Stored interview sessions
            </p>
            <p className="mt-1 font-mono text-sm font-semibold">
              {remainingSessions}
            </p>
          </div>
        </div>
      </section>

      <section className="coach-card flex items-center justify-between gap-4 p-6">
        <div>
          <h2 className="font-display text-lg font-bold">Appearance</h2>
          <p className="mt-0.5 text-sm text-[var(--text-muted)]">
            Switch between dark and light mode (follows system preference by
            default).
          </p>
        </div>
        <ThemeToggle />
      </section>

      <section className="coach-card space-y-4 border-[var(--danger)]/40 p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--danger-soft)] text-[var(--danger)]">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h2 className="font-display text-lg font-bold">Delete my data</h2>
            <p className="text-sm text-[var(--text-muted)]">
              Permanently erase all of your stored interview sessions, questions,
              answers, and AI feedback. Your login account stays active, and this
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
              All your interview sessions and answers have been deleted.
            </span>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-[var(--danger)]/40 bg-[var(--danger-soft)] px-4 py-3 text-sm"
          >
            {error}
          </div>
        )}

        {!showConfirm ? (
          <button
            type="button"
            onClick={() => {
              setShowConfirm(true);
              setDeletedSuccess(false);
              setError(null);
            }}
            className="inline-flex items-center gap-2 rounded-xl border border-[var(--danger)]/50 bg-[var(--danger-soft)] px-4 py-2.5 text-sm font-semibold text-[var(--danger)] transition hover:opacity-90"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            Delete my data
          </button>
        ) : (
          <div className="space-y-3 rounded-xl border border-[var(--danger)]/40 bg-[var(--bg-elevated)] p-4">
            <label
              htmlFor="delete-confirm-input"
              className="block text-xs font-semibold text-[var(--text)]"
            >
              Type <span className="font-mono text-[var(--danger)]">DELETE</span>{" "}
              to confirm removing all sessions and answers:
            </label>
            <input
              id="delete-confirm-input"
              type="text"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder="DELETE"
              className="w-full max-w-xs rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm outline-none focus:border-[var(--danger)]"
            />
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={handleDeleteAllData}
                disabled={
                  deleting || confirmText.trim().toUpperCase() !== "DELETE"
                }
                className="inline-flex items-center gap-2 rounded-lg bg-[var(--danger)] px-4 py-2 text-xs font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {deleting && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                )}
                Permanently delete my data
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowConfirm(false);
                  setConfirmText("");
                  setError(null);
                }}
                disabled={deleting}
                className="rounded-lg border border-[var(--border)] px-4 py-2 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text)]"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
