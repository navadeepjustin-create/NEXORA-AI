import { FileQuestion } from "lucide-react";
import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[65vh] max-w-lg flex-col items-center justify-center px-4 text-center">
      <div className="coach-card w-full space-y-5 p-8">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)]">
          <FileQuestion className="h-6 w-6" aria-hidden="true" />
        </div>
        <div className="space-y-2">
          <h1 className="font-display text-2xl font-bold">Page not found</h1>
          <p className="text-sm text-[var(--text-muted)]">
            The page or interview session you requested does not exist or you do
            not have access to view it.
          </p>
        </div>
        <div className="flex justify-center gap-3">
          <Link
            href="/dashboard"
            className="rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[var(--accent-strong)]"
          >
            Go to Dashboard
          </Link>
          <Link
            href="/"
            className="rounded-lg border border-[var(--border)] px-4 py-2 text-sm font-medium text-[var(--text)] transition hover:bg-[var(--surface-hover)]"
          >
            Home
          </Link>
        </div>
      </div>
    </div>
  );
}
