"use client";

import { Music2, Pause, Play, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { SaveCoachItemButton } from "@/components/coaches/SavedCoachItemsPanel";
import { Button } from "@/components/ui/Button";
import { Dropdown } from "@/components/ui/Input";
import type { MusicRoutineOutput } from "@/lib/coaches/schemas";

export function MusicStudio({
  onContextChange,
}: {
  onContextChange: (ctx: string) => void;
}) {
  const [instrument, setInstrument] = useState("Guitar");
  const [level, setLevel] = useState("Intermediate");
  const [bpm, setBpm] = useState(92);
  const [metronomeOn, setMetronomeOn] = useState(false);
  const [beat, setBeat] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [routine, setRoutine] = useState<MusicRoutineOutput | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    if (!metronomeOn) return;

    const intervalMs = Math.round((60 / Math.max(40, bpm)) * 1000);
    const id = window.setInterval(() => {
      setBeat((prev) => (prev + 1) % 4);
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext;
        if (!AudioCtx) return;
        if (!audioCtxRef.current) {
          audioCtxRef.current = new AudioCtx();
        }
        const ctx = audioCtxRef.current;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.value = 880;
        gain.gain.setValueAtTime(0.08, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.05);
      } catch {
        // Ignore audio context restriction if blocked
      }
    }, intervalMs);

    return () => window.clearInterval(id);
  }, [metronomeOn, bpm]);

  async function generateRoutine() {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/coaches/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          coachSlug: "music",
          mode: "routine",
          input: { instrument, level, bpm },
        }),
      });
      const payload = (await res.json().catch(() => null)) as {
        data?: MusicRoutineOutput;
        error?: string;
      } | null;
      if (!res.ok || !payload?.data) {
        setError(payload?.error ?? "Unable to generate practice routine.");
        return;
      }
      setRoutine(payload.data);
      setBpm(payload.data.bpmSuggested);
      onContextChange(`Instrument: ${instrument} (${level}), BPM: ${payload.data.bpmSuggested}`);
    } catch {
      setError("Network error while creating practice routine.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="nexora-card space-y-5 p-6">
        <h2 className="font-display text-lg font-bold">
          Practice Studio &amp; Metronome
        </h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor="music-inst"
              className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]"
            >
              Instrument / Discipline
            </label>
            <Dropdown
              id="music-inst"
              value={instrument}
              onChange={(e) => setInstrument(e.target.value)}
            >
              <option value="Guitar">Guitar</option>
              <option value="Piano">Piano</option>
              <option value="Vocals">Vocals</option>
              <option value="Music Production">Music Production</option>
              <option value="Ear Training & Theory">Ear Training &amp; Theory</option>
            </Dropdown>
          </div>
          <div className="space-y-1.5">
            <label
              htmlFor="music-level"
              className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]"
            >
              Skill Level
            </label>
            <Dropdown
              id="music-level"
              value={level}
              onChange={(e) => setLevel(e.target.value)}
            >
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </Dropdown>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4">
          <div className="space-y-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Interactive Metronome
            </span>
            <div className="flex items-center gap-3">
              <span className="font-mono text-2xl font-bold tabular-nums text-[var(--text)]">
                {bpm} BPM
              </span>
              <div className="flex gap-1.5">
                {[0, 1, 2, 3].map((idx) => (
                  <span
                    key={idx}
                    className={`h-2.5 w-2.5 rounded-full transition ${
                      metronomeOn && beat === idx
                        ? "bg-[var(--accent)] scale-110"
                        : "bg-[var(--border)]"
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <input
              type="range"
              aria-label="Tempo BPM"
              min={50}
              max={180}
              value={bpm}
              onChange={(e) => setBpm(Number(e.target.value))}
              className="w-28 accent-[var(--accent)]"
            />
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setMetronomeOn((prev) => !prev)}
            >
              {metronomeOn ? (
                <>
                  <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                  Stop
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                  Start
                </>
              )}
            </Button>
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

        <Button variant="primary" onClick={generateRoutine} loading={loading}>
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          Build Practice Routine
        </Button>
      </div>

      {routine && (
        <div className="nexora-card space-y-4 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
            <h3 className="flex items-center gap-2 font-display text-lg font-bold">
              <Music2 className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
              {routine.title}
            </h3>
            <SaveCoachItemButton
              coachSlug="music"
              itemType="practice_routine"
              title={routine.title}
              content={routine}
              label="Save routine"
            />
          </div>
          <div className="space-y-2.5">
            {routine.warmups.map((w, idx) => (
              <div
                key={idx}
                className="rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold">{w.name}</span>
                  <span className="font-mono text-xs text-[var(--accent)]">
                    {w.minutes} min
                  </span>
                </div>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  {w.instruction}
                </p>
              </div>
            ))}
          </div>
          <p className="text-xs text-[var(--text)]">
            <strong className="text-[var(--accent)]">Theory Focus:</strong>{" "}
            {routine.theoryFocus}
          </p>
          <p className="text-xs text-[var(--text-muted)]">{routine.practiceTip}</p>
        </div>
      )}
    </div>
  );
}
