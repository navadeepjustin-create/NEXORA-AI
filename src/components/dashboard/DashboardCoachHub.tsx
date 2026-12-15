"use client";

import { ArrowRight, Clock, Search, Sparkles } from "lucide-react";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { CoachCard } from "@/components/coaches/CoachCard";
import { CoachIcon } from "@/components/coaches/CoachIcon";
import { buttonClasses } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { EmptyState } from "@/components/ui/States";
import {
  COACH_CATALOG,
  filterCoaches,
  getCoachBySlug,
} from "@/lib/coaches/catalog";
import {
  getRecentCoaches,
  type CoachUsageEntry,
} from "@/lib/coaches/history";
import type { DbRecentCoachEntry } from "@/lib/dashboard/analytics";

const EMPTY_RECENT: CoachUsageEntry[] = [];

function subscribeActivity(cb: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("nexora-activity-change", cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener("nexora-activity-change", cb);
    window.removeEventListener("storage", cb);
  };
}

export function DashboardCoachHub({
  userId,
  dbRecentCoaches = [],
}: {
  userId: string;
  dbRecentCoaches?: DbRecentCoachEntry[];
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [showAllCoaches, setShowAllCoaches] = useState(false);

  const localRecent = useSyncExternalStore<CoachUsageEntry[]>(
    subscribeActivity,
    () => getRecentCoaches(userId),
    () => EMPTY_RECENT
  );

  // Merge Postgres-derived recent coaches with local recent visits without duplicating
  const mergedRecentMap = new Map<string, CoachUsageEntry>();
  for (const item of dbRecentCoaches) {
    mergedRecentMap.set(item.slug, {
      slug: item.slug,
      lastUsedAt: item.lastUsedAt,
      sessionsCount: item.sessionsCount,
    });
  }
  for (const item of localRecent) {
    const existing = mergedRecentMap.get(item.slug);
    if (!existing) {
      mergedRecentMap.set(item.slug, item);
    } else {
      mergedRecentMap.set(item.slug, {
        slug: item.slug,
        lastUsedAt:
          new Date(item.lastUsedAt).getTime() >
          new Date(existing.lastUsedAt).getTime()
            ? item.lastUsedAt
            : existing.lastUsedAt,
        sessionsCount: Math.max(existing.sessionsCount, item.sessionsCount),
      });
    }
  }

  const recentCoaches = Array.from(mergedRecentMap.values())
    .sort(
      (a, b) =>
        new Date(b.lastUsedAt).getTime() - new Date(a.lastUsedAt).getTime()
    )
    .map((entry) => ({
      entry,
      coach: getCoachBySlug(entry.slug),
    }))
    .filter(
      (item): item is { entry: CoachUsageEntry; coach: NonNullable<typeof item.coach> } =>
        Boolean(item.coach)
    )
    .slice(0, 4);

  const filteredCoaches = filterCoaches(COACH_CATALOG, { query: searchQuery });
  const visibleCoaches =
    searchQuery.trim() || showAllCoaches
      ? filteredCoaches
      : filteredCoaches.filter((c) => c.featured);

  return (
    <div className="space-y-8">
      {/* Search bar for AI coaches */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-md">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search all 10 AI coaches (Interview, Chef, Coding, Sports...)"
            aria-label="Search AI coaches"
            className="pl-10"
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowAllCoaches((prev) => !prev)}
            className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text)] transition hover:border-[var(--border-hover)]"
          >
            {showAllCoaches ? "Show Featured Only" : "Show All 10 Coaches"}
          </button>
          <Link
            href="/coaches"
            className={buttonClasses({ variant: "secondary", size: "sm" })}
          >
            Marketplace
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Recently used coaches */}
      {recentCoaches.length > 0 && !searchQuery.trim() && (
        <section className="space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Recently Used Coaches</span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {recentCoaches.map(({ coach, entry }) => (
              <Link
                key={coach.slug}
                href={coach.href}
                className="nexora-card nexora-card-interactive flex items-center gap-3 p-3.5"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--accent)]">
                  <CoachIcon slug={coach.slug} className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-[var(--text)]">
                    {coach.name}
                  </p>
                  <p className="truncate text-xs text-[var(--text-muted)]">
                    {entry.sessionsCount} visit
                    {entry.sessionsCount === 1 ? "" : "s"}
                  </p>
                </div>
                <ArrowRight
                  className="h-4 w-4 shrink-0 text-[var(--text-muted)]"
                  aria-hidden="true"
                />
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Featured / Filtered Coaches */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold">
            {searchQuery.trim()
              ? `Matching Coaches (${visibleCoaches.length})`
              : showAllCoaches
              ? "All 10 AI Coaches"
              : "Featured AI Coaches"}
          </h2>
        </div>

        {visibleCoaches.length === 0 ? (
          <EmptyState
            icon={Sparkles}
            title="No matching coaches"
            description="No AI coach matched that search query."
            action={
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className={buttonClasses({ variant: "secondary", size: "sm" })}
              >
                Clear search
              </button>
            }
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {visibleCoaches.map((coach) => (
              <CoachCard key={coach.slug} coach={coach} compact />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
