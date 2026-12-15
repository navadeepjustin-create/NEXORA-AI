"use client";

import { Loader2, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useToast } from "@/components/ui/Toast";

export function DeleteSessionButton({ sessionId }: { sessionId: string }) {
  const router = useRouter();
  const { pushToast } = useToast();
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function handleDelete() {
    setDeleting(true);
    try {
      const response = await fetch(`/api/interview/${sessionId}`, {
        method: "DELETE",
      });
      if (response.ok) {
        pushToast("Interview session deleted.", "success");
        router.refresh();
      } else {
        const payload = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        pushToast(
          payload?.error ?? "Could not delete interview session.",
          "error"
        );
      }
    } catch {
      pushToast("Network error while deleting interview session.", "error");
    } finally {
      setDeleting(false);
      setConfirming(false);
    }
  }

  if (confirming) {
    return (
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={handleDelete}
          disabled={deleting}
          className="inline-flex items-center gap-1 rounded-lg bg-[var(--danger)] px-2.5 py-1.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
        >
          {deleting && (
            <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
          )}
          Confirm
        </button>
        <button
          type="button"
          onClick={() => setConfirming(false)}
          disabled={deleting}
          className="rounded-lg border border-[var(--border)] px-2 py-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--text)]"
        >
          Cancel
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setConfirming(true)}
      aria-label="Delete session"
      title="Delete session"
      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--text-muted)] transition hover:border-[var(--danger)] hover:text-[var(--danger)]"
    >
      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
    </button>
  );
}
