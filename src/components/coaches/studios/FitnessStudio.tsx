"use client";

import { CheckCircle2, Dumbbell, Sparkles } from "lucide-react";
import { useState } from "react";
import { SaveCoachItemButton } from "@/components/coaches/SavedCoachItemsPanel";
import { Button } from "@/components/ui/Button";
import { Dropdown } from "@/components/ui/Input";
import type { FitnessWorkoutOutput } from "@/lib/coaches/schemas";

export function FitnessStudio({
  onContextChange,
}: {
  onContextChange: (ctx: string) => void;
}) {
  const [goal, setGoal] = useState("Strength");
  const [equipment, setEquipment] = useState("Dumbbells");
  const [minutes, setMinutes] = useState("35");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [workout, setWorkout] = useState<FitnessWorkoutOutput | null>(null);
  const [doneMap, setDoneMap] = useState<Record<string, boolean>>({});

  async function generateWorkout() {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/coaches/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          coachSlug: "fitness",
          mode: "workout",
          input: { goal, equipment, minutes: Number(minutes) },
        }),
      });
      const payload = (await res.json().catch(() => null)) as {
        data?: FitnessWorkoutOutput;
        error?: string;
      } | null;
      if (!res.ok || !payload?.data) {
        setError(payload?.error ?? "Unable to generate workout.");
        return;
      }
      setWorkout(payload.data);
      setDoneMap({});
      onContextChange(
        `Workout: ${payload.data.title} (${goal}, ${equipment}, ${minutes}m)`
      );
    } catch {
      setError("Network error while creating workout.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="nexora-card space-y-5 p-6">
        <h2 className="font-display text-lg font-bold">Workout Session Builder</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <label
              htmlFor="fit-goal"
              className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]"
            >
              Goal
            </label>
            <Dropdown
              id="fit-goal"
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
            >
              <option value="Strength">Strength</option>
              <option value="Hypertrophy">Hypertrophy</option>
              <option value="Fat Loss & Conditioning">Conditioning</option>
              <option value="Mobility & Core">Mobility &amp; Core</option>
            </Dropdown>
          </div>
          <div className="space-y-1.5">
            <label
              htmlFor="fit-equip"
              className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]"
            >
              Equipment
            </label>
            <Dropdown
              id="fit-equip"
              value={equipment}
              onChange={(e) => setEquipment(e.target.value)}
            >
              <option value="Bodyweight">Bodyweight</option>
              <option value="Dumbbells">Dumbbells</option>
              <option value="Full Gym">Full Gym</option>
            </Dropdown>
          </div>
          <div className="space-y-1.5">
            <label
              htmlFor="fit-mins"
              className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]"
            >
              Duration
            </label>
            <Dropdown
              id="fit-mins"
              value={minutes}
              onChange={(e) => setMinutes(e.target.value)}
            >
              <option value="20">20 minutes</option>
              <option value="35">35 minutes</option>
              <option value="50">50 minutes</option>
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

        <Button variant="primary" onClick={generateWorkout} loading={loading}>
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          Generate Workout
        </Button>
      </div>

      {workout && (
        <div className="nexora-card space-y-4 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
            <h3 className="flex items-center gap-2 font-display text-lg font-bold">
              <Dumbbell className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
              {workout.title}
            </h3>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md border border-[var(--badge-border)] bg-[var(--badge-bg)] px-2.5 py-0.5 font-mono text-xs font-medium text-[var(--badge-text)]">
                ~{workout.totalMinutes} min · {workout.focus}
              </span>
              <SaveCoachItemButton
                coachSlug="fitness"
                itemType="workout_plan"
                title={workout.title}
                content={workout}
                label="Save workout"
              />
            </div>
          </div>

          <div className="space-y-2.5">
            {workout.exercises.map((ex) => {
              const done = Boolean(doneMap[ex.name]);
              return (
                <button
                  key={ex.name}
                  type="button"
                  onClick={() =>
                    setDoneMap((prev) => ({ ...prev, [ex.name]: !done }))
                  }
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
                      <span className="text-sm font-semibold">{ex.name}</span>
                      <span className="font-mono text-xs font-medium text-[var(--accent)]">
                        {ex.setsReps} · {ex.restSeconds}s rest
                      </span>
                    </div>
                    <p className="text-xs text-[var(--text-muted)]">
                      Form cue: {ex.formCue}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="rounded-lg border border-[var(--badge-border)] bg-[var(--badge-bg)] p-3.5 text-xs">
            <strong className="text-[var(--badge-text)]">Recovery Note:</strong>{" "}
            {workout.recoveryTip}
          </div>
        </div>
      )}
    </div>
  );
}
