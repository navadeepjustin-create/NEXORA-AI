"use client";

import { Bookmark, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { SaveCoachItemButton } from "@/components/coaches/SavedCoachItemsPanel";
import { Button } from "@/components/ui/Button";
import { Dropdown, Input } from "@/components/ui/Input";
import { getCoachProgress, saveCoachProgress } from "@/lib/coaches/history";
import {
  fetchCoachProgressFromDb,
  saveCoachProgressToDb,
} from "@/lib/coaches/persistence";
import type { CreativityBoardOutput } from "@/lib/coaches/schemas";

export function CreativityStudio({
  userId,
  onContextChange,
}: {
  userId?: string;
  onContextChange: (ctx: string) => void;
}) {
  const [medium, setMedium] = useState("Storytelling & Writing");
  const [framework, setFramework] = useState("SCAMPER");
  const [topic, setTopic] = useState("A keynote opening about human + AI collaboration");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [board, setBoard] = useState<CreativityBoardOutput | null>(null);
  const [pinned, setPinned] = useState<string[]>(() =>
    getCoachProgress<string[]>("creativity", [], userId)
  );

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    async function syncProgress() {
      const dbPinned = await fetchCoachProgressFromDb<string[]>(
        "creativity",
        "pinned_angles",
        []
      );
      if (!cancelled && Array.isArray(dbPinned) && dbPinned.length > 0) {
        setPinned((prev) =>
          Array.from(new Set([...dbPinned, ...prev])).slice(0, 8)
        );
      }
    }
    void syncProgress();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  async function generateAngles() {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/coaches/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          coachSlug: "creativity",
          mode: "ideation",
          input: { medium, framework, topic },
        }),
      });
      const payload = (await res.json().catch(() => null)) as {
        data?: CreativityBoardOutput;
        error?: string;
      } | null;
      if (!res.ok || !payload?.data) {
        setError(payload?.error ?? "Unable to generate creative angles.");
        return;
      }
      setBoard(payload.data);
      onContextChange(`Creative framework: ${framework}, Seed: ${topic}`);
    } catch {
      setError("Network error while brainstorming.");
    } finally {
      setLoading(false);
    }
  }

  function togglePin(hookText: string) {
    const next = pinned.includes(hookText)
      ? pinned.filter((item) => item !== hookText)
      : [hookText, ...pinned].slice(0, 8);
    setPinned(next);
    saveCoachProgress("creativity", next, userId);
    void saveCoachProgressToDb("creativity", "pinned_angles", next);
  }

  return (
    <div className="space-y-6">
      <div className="nexora-card space-y-5 p-6">
        <h2 className="font-display text-lg font-bold">
          Ideation &amp; Storytelling Canvas
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor="crea-med"
              className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]"
            >
              Creative Medium
            </label>
            <Dropdown
              id="crea-med"
              value={medium}
              onChange={(e) => setMedium(e.target.value)}
            >
              <option value="Storytelling & Writing">Storytelling &amp; Writing</option>
              <option value="Product Design">Product Design</option>
              <option value="Content & Video Hooks">Content &amp; Video Hooks</option>
              <option value="Brand & Naming">Brand &amp; Naming</option>
            </Dropdown>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="crea-fw"
              className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]"
            >
              Framework
            </label>
            <Dropdown
              id="crea-fw"
              value={framework}
              onChange={(e) => setFramework(e.target.value)}
            >
              <option value="SCAMPER">SCAMPER</option>
              <option value="First Principles">First Principles</option>
              <option value="Hero's Journey">Hero&apos;s Journey</option>
              <option value="Contrarian Angles">Contrarian Angles</option>
            </Dropdown>
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="crea-seed"
            className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]"
          >
            Idea Seed or Brief
          </label>
          <Input
            id="crea-seed"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="Describe what you want to create or reimagine..."
          />
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-[var(--danger)]/40 bg-[var(--danger-soft)] p-3 text-sm"
          >
            {error}
          </div>
        )}

        <Button
          variant="primary"
          onClick={generateAngles}
          loading={loading}
          disabled={!topic.trim()}
        >
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          Spark Creative Angles
        </Button>
      </div>

      {board && (
        <div className="nexora-card space-y-4 p-6">
          <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[var(--border)] pb-3">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                {board.frameworkUsed}
              </span>
              <h3 className="mt-1 font-display text-lg font-bold">
                {board.centralTheme}
              </h3>
            </div>
            <SaveCoachItemButton
              coachSlug="creativity"
              itemType="idea_board"
              title={board.centralTheme}
              content={board}
              label="Save board"
            />
          </div>

          <div className="space-y-3">
            {board.angles.map((angle, idx) => {
              const isPinned = pinned.includes(angle.hook);
              return (
                <div
                  key={idx}
                  className="rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <h4 className="font-display text-sm font-semibold text-[var(--text)]">
                      {angle.title}
                    </h4>
                    <button
                      type="button"
                      onClick={() => togglePin(angle.hook)}
                      aria-label="Pin idea"
                      className={`rounded-md p-1.5 transition ${
                        isPinned
                          ? "bg-[var(--badge-bg)] text-[var(--accent)]"
                          : "text-[var(--text-muted)] hover:text-[var(--text)]"
                      }`}
                    >
                      <Bookmark className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                  <p className="mt-1 text-sm text-[var(--text)]">{angle.hook}</p>
                  <p className="mt-2 text-xs text-[var(--text-muted)]">
                    Exercise: {angle.promptExercise}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="rounded-lg border border-[var(--badge-border)] bg-[var(--badge-bg)] p-3.5 text-xs">
            <strong className="text-[var(--badge-text)]">Constraint Challenge:</strong>{" "}
            {board.constraintChallenge}
          </div>
        </div>
      )}
    </div>
  );
}
