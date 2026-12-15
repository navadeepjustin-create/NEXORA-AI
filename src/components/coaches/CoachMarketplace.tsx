"use client";

import { Search, Sparkles } from "lucide-react";
import { useState } from "react";
import { CoachCard } from "@/components/coaches/CoachCard";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { EmptyState } from "@/components/ui/States";
import {
  COACH_CATALOG,
  COACH_CATEGORIES,
  filterCoaches,
  type CoachCategory,
} from "@/lib/coaches/catalog";

export function CoachMarketplace() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<CoachCategory>("All");

  const filtered = filterCoaches(COACH_CATALOG, { query, category });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="relative w-full xl:max-w-xs">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search coaches by skill, topic, or role..."
            aria-label="Search AI coaches"
            className="pl-10"
          />
        </div>

        <div
          role="group"
          aria-label="Filter coaches by category"
          className="flex flex-wrap gap-1.5"
        >
          {COACH_CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                aria-pressed={active}
                className={`rounded-md border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition ${
                  active
                    ? "border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)]"
                    : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:border-[var(--border-hover)] hover:text-[var(--text)]"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title="No matching AI coaches"
          description="Try clearing your search or switching back to All categories."
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setQuery("");
                setCategory("All");
              }}
            >
              Reset filters
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((coach) => (
            <CoachCard key={coach.slug} coach={coach} />
          ))}
        </div>
      )}
    </div>
  );
}
