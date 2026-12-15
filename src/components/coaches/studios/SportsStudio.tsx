"use client";

import { CheckCircle2, Sparkles, Trophy } from "lucide-react";
import { useEffect, useState } from "react";
import { SaveCoachItemButton } from "@/components/coaches/SavedCoachItemsPanel";
import { Button } from "@/components/ui/Button";
import { Dropdown } from "@/components/ui/Input";
import { getCoachProgress, saveCoachProgress } from "@/lib/coaches/history";
import {
  fetchCoachProgressFromDb,
  saveCoachProgressToDb,
} from "@/lib/coaches/persistence";
import type { SportsPlanOutput } from "@/lib/coaches/schemas";

const SPORTS = ["Basketball", "Soccer", "Tennis", "Running", "Swimming", "Cricket"];

export function SportsStudio({
  userId,
  onContextChange,
}: {
  userId?: string;
  onContextChange: (ctx: string) => void;
}) {
  const [sport, setSport] = useState("Basketball");
  const [focus, setFocus] = useState("Mechanics & Technique");
  const [daysPerWeek, setDaysPerWeek] = useState("4");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [plan, setPlan] = useState<SportsPlanOutput | null>(null);
  const [completedDrills, setCompletedDrills] = useState<Record<string, boolean>>(() =>
    getCoachProgress<Record<string, boolean>>("sports", {}, userId)
  );

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    async function syncProgress() {
      const dbProgress = await fetchCoachProgressFromDb<Record<string, boolean>>(
        "sports",
        "drills",
        {}
      );
      if (!cancelled && Object.keys(dbProgress).length > 0) {
        setCompletedDrills((prev) => ({ ...dbProgress, ...prev }));
      }
    }
    void syncProgress();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  async function generatePlan() {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/coaches/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          coachSlug: "sports",
          mode: "plan",
          input: { sport, focus, daysPerWeek: Number(daysPerWeek) },
        }),
      });
      const payload = (await res.json().catch(() => null)) as {
        data?: SportsPlanOutput;
        error?: string;
      } | null;
      if (!res.ok || !payload?.data) {
        setError(payload?.error ?? "Unable to generate practice plan.");
        return;
      }
      setPlan(payload.data);
      onContextChange(`Sport: ${sport}, Focus: ${focus}, Plan: ${payload.data.title}`);
    } catch {
      setError("Network error while building sports plan.");
    } finally {
      setLoading(false);
    }
  }

  function toggleDrill(drillName: string) {
    const key = `${sport}:${drillName}`;
    const updated = { ...completedDrills, [key]: !completedDrills[key] };
    setCompletedDrills(updated);
    saveCoachProgress("sports", updated, userId);
    void saveCoachProgressToDb("sports", "drills", updated);
  }

  const completedCount = plan
    ? plan.drills.filter((d) => completedDrills[`${sport}:${d.name}`]).length
    : 0;

  return (
    <div className="space-y-6">
      <div className="nexora-card space-y-5 p-6">
        <div className="space-y-2">
          <h2 className="font-display text-lg font-bold">Sport &amp; Practice Planner</h2>
          <div className="flex flex-wrap gap-2">
            {SPORTS.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setSport(item)}
                aria-pressed={sport === item}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                  sport === item
                    ? "border-[var(--badge-border)] bg-[var(--badge-bg)] text-[var(--badge-text)]"
                    : "border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text)]"
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor="sports-focus"
              className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]"
            >
              Training Focus
            </label>
            <Dropdown
              id="sports-focus"
              value={focus}
              onChange={(e) => setFocus(e.target.value)}
            >
              <option value="Mechanics & Technique">Mechanics &amp; Technique</option>
              <option value="Stamina & Conditioning">Stamina &amp; Conditioning</option>
              <option value="Game Strategy">Game Strategy &amp; IQ</option>
              <option value="Speed & Agility">Speed &amp; Agility</option>
            </Dropdown>
          </div>
          <div className="space-y-1.5">
            <label
              htmlFor="sports-days"
              className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]"
            >
              Sessions per Week
            </label>
            <Dropdown
              id="sports-days"
              value={daysPerWeek}
              onChange={(e) => setDaysPerWeek(e.target.value)}
            >
              <option value="3">3 days / week</option>
              <option value="4">4 days / week</option>
              <option value="5">5 days / week</option>
              <option value="6">6 days / week</option>
            </Dropdown>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-[var(--danger)]/40 bg-[var(--danger-soft)] p-3 text-sm"
          >
            {error}
          </div>
        )}

        <Button variant="primary" onClick={generatePlan} loading={loading}>
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          Build {sport} Practice Plan
        </Button>
      </div>

      {plan && (
        <div className="nexora-card space-y-5 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
            <div>
              <h3 className="flex items-center gap-2 font-display text-lg font-bold">
                <Trophy className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                {plan.title}
              </h3>
              <p className="text-xs text-[var(--text-muted)]">{plan.focusSummary}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md border border-[var(--badge-border)] bg-[var(--badge-bg)] px-2.5 py-0.5 font-mono text-xs font-medium text-[var(--badge-text)]">
                {completedCount} / {plan.drills.length} drills done
              </span>
              <SaveCoachItemButton
                coachSlug="sports"
                itemType="training_plan"
                title={plan.title}
                content={plan}
                label="Save plan"
              />
            </div>
          </div>

          <div className="space-y-2.5">
            {plan.drills.map((drill) => {
              const done = Boolean(completedDrills[`${sport}:${drill.name}`]);
              return (
                <button
                  key={drill.name}
                  type="button"
                  onClick={() => toggleDrill(drill.name)}
                  className={`flex w-full items-start gap-3 rounded-lg border p-4 text-left transition ${
                    done
                      ? "border-[var(--success)]/45 bg-[var(--success-soft)]"
                      : "border-[var(--border)] bg-[var(--bg-elevated)] hover:border-[var(--border-hover)]"
                  }`}
                >
                  <CheckCircle2
                    className={`mt-0.5 h-4 w-4 shrink-0 ${
                      done ? "text-[var(--success)]" : "text-[var(--accent)]"
                    }`}
                    aria-hidden="true"
                  />
                  <div className="flex-1 space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[var(--text)]">
                        {drill.name}
                      </span>
                      <span className="text-xs font-medium text-[var(--accent)]">
                        {drill.duration} · {drill.intensity}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--text-muted)]">
                      {drill.instructions}
                    </p>
                    <p className="text-[11px] font-medium text-[var(--badge-text)]">
                      Track: {drill.metric}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="space-y-2 border-t border-[var(--border)] pt-4">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Weekly Cadence
            </h4>
            <ul className="grid gap-2 text-xs sm:grid-cols-2">
              {plan.weeklySchedule.map((day, idx) => (
                <li
                  key={idx}
                  className="rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-2"
                >
                  {day}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
