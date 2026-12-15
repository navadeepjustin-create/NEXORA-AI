"use client";

import { Code2, Sparkles } from "lucide-react";
import { useState } from "react";
import { SaveCoachItemButton } from "@/components/coaches/SavedCoachItemsPanel";
import { Button } from "@/components/ui/Button";
import { Dropdown, Textarea } from "@/components/ui/Input";
import type { CodingLabOutput } from "@/lib/coaches/schemas";

const PATHS = [
  "Algorithms & DS",
  "TypeScript Patterns",
  "System Design",
  "SQL Mastery",
  "React Architecture",
];

export function CodingStudio({
  onContextChange,
}: {
  onContextChange: (ctx: string) => void;
}) {
  const [track, setTrack] = useState("Algorithms & DS");
  const [mode, setMode] = useState<"challenge" | "explain">("challenge");
  const [difficulty, setDifficulty] = useState("Medium");
  const [codeInput, setCodeInput] = useState(
    `function debounce<T extends (...args: unknown[]) => void>(fn: T, ms: number) {\n  let timer: ReturnType<typeof setTimeout>;\n  return (...args: Parameters<T>) => {\n    clearTimeout(timer);\n    timer = setTimeout(() => fn(...args), ms);\n  };\n}`
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [output, setOutput] = useState<CodingLabOutput | null>(null);

  async function runLab() {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/coaches/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          coachSlug: "coding",
          mode,
          input:
            mode === "explain"
              ? { track, code: codeInput }
              : { track, difficulty },
        }),
      });
      const payload = (await res.json().catch(() => null)) as {
        data?: CodingLabOutput;
        error?: string;
      } | null;
      if (!res.ok || !payload?.data) {
        setError(payload?.error ?? "Unable to run coding lab.");
        return;
      }
      setOutput(payload.data);
      onContextChange(
        `Coding track: ${track}, Mode: ${mode}, Title: ${payload.data.title}`
      );
    } catch {
      setError("Network error while calling Coding Coach.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="nexora-card space-y-5 p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold">
            Coding Paths &amp; Code Lab
          </h2>
          <div className="flex rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] p-1">
            {(["challenge", "explain"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setMode(tab)}
                className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                  mode === tab
                    ? "bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)]"
                    : "text-[var(--text-muted)] hover:text-[var(--text)]"
                }`}
              >
                {tab === "challenge" ? "Challenge" : "Explain Code"}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {PATHS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setTrack(p)}
              aria-pressed={track === p}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                track === p
                  ? "border-[var(--badge-border)] bg-[var(--badge-bg)] text-[var(--badge-text)]"
                  : "border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text)]"
              }`}
            >
              {p}
            </button>
          ))}
        </div>

        {mode === "challenge" ? (
          <div className="max-w-xs space-y-1.5">
            <label
              htmlFor="coding-diff"
              className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]"
            >
              Difficulty
            </label>
            <Dropdown
              id="coding-diff"
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
            >
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </Dropdown>
          </div>
        ) : (
          <div className="space-y-1.5">
            <label
              htmlFor="coding-snippet"
              className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]"
            >
              Paste Code to Explain &amp; Review
            </label>
            <Textarea
              id="coding-snippet"
              rows={6}
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value)}
              className="font-mono text-base sm:text-xs"
            />
          </div>
        )}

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
          onClick={runLab}
          loading={loading}
          disabled={mode === "explain" && !codeInput.trim()}
        >
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          {mode === "challenge"
            ? "Generate Coding Challenge"
            : "Explain & Review Code"}
        </Button>
      </div>

      {output && (
        <div className="nexora-card space-y-4 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
            <h3 className="flex items-center gap-2 font-display text-lg font-bold">
              <Code2 className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
              {output.title}
            </h3>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md border border-[var(--badge-border)] bg-[var(--badge-bg)] px-2 py-0.5 font-mono text-xs font-medium text-[var(--badge-text)]">
                {output.language}
              </span>
              <SaveCoachItemButton
                coachSlug="coding"
                itemType="coding_lab"
                title={output.title}
                content={output}
                label="Save lab"
              />
            </div>
          </div>

          <p className="text-sm text-[var(--text-muted)]">{output.summary}</p>
          <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] p-4 text-sm leading-relaxed">
            {output.challengeOrAnalysis}
          </div>

          <ul className="space-y-1.5 text-xs text-[var(--text)]">
            {output.keyPoints.map((pt, idx) => (
              <li
                key={idx}
                className="rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-3.5 py-2.5"
              >
                • {pt}
              </li>
            ))}
          </ul>

          <pre className="overflow-x-auto rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] p-4 font-mono text-xs text-[var(--text)]">
            <code>{output.exampleSnippet}</code>
          </pre>

          <p className="text-xs text-[var(--accent)]">
            <strong>Complexity &amp; Tradeoffs:</strong> {output.complexityNote}
          </p>
        </div>
      )}
    </div>
  );
}
