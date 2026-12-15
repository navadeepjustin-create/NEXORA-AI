import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { CoachIcon } from "@/components/coaches/CoachIcon";
import type { CoachDefinition } from "@/lib/coaches/catalog";

export function CoachCard({
  coach,
  compact = false,
}: {
  coach: CoachDefinition;
  compact?: boolean;
}) {
  return (
    <Link
      href={coach.href}
      className="group nexora-card nexora-card-interactive flex flex-col justify-between p-5"
    >
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--text)] transition-colors group-hover:border-[var(--border-hover)] group-hover:text-[var(--accent)]">
            <CoachIcon slug={coach.slug} className="h-4 w-4" />
          </div>

          <span className="rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-muted)]">
            {coach.category}
          </span>
        </div>

        <div className="space-y-1">
          <h3 className="font-display text-base font-semibold tracking-tight text-[var(--text)]">
            {coach.name}
          </h3>
          <p className="text-sm leading-relaxed text-[var(--text-muted)]">
            {compact ? coach.tagline : coach.description}
          </p>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-[var(--border)] pt-3 text-xs">
        <span className="font-medium text-[var(--text-muted)]">{coach.badge}</span>
        <span className="inline-flex items-center gap-1 font-medium text-[var(--text)] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[var(--accent)]">
          Start coaching
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      </div>
    </Link>
  );
}
