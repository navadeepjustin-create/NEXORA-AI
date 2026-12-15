import { FileQuestion } from "lucide-react";
import Link from "next/link";
import { buttonClasses } from "@/components/ui/Button";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[65vh] max-w-lg flex-col items-center justify-center px-4 text-center">
      <div className="nexora-card w-full space-y-5 p-8">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-lg border border-[var(--badge-border)] bg-[var(--badge-bg)] text-[var(--accent)]">
          <FileQuestion className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="space-y-2">
          <h1 className="font-display text-2xl font-bold">Page not found</h1>
          <p className="text-sm text-[var(--text-muted)]">
            The page or session you requested does not exist or is private to
            another account.
          </p>
        </div>
        <div className="flex justify-center gap-3">
          <Link
            href="/dashboard"
            className={buttonClasses({ variant: "primary", size: "md" })}
          >
            Go to Dashboard
          </Link>
          <Link
            href="/coaches"
            className={buttonClasses({ variant: "secondary", size: "md" })}
          >
            Explore Coaches
          </Link>
        </div>
      </div>
    </div>
  );
}
