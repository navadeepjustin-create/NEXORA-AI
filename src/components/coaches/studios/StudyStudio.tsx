"use client";

import { CheckCircle2, GraduationCap, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { SaveCoachItemButton } from "@/components/coaches/SavedCoachItemsPanel";
import { Button } from "@/components/ui/Button";
import { Dropdown, Input } from "@/components/ui/Input";
import { getCoachProgress, saveCoachProgress } from "@/lib/coaches/history";
import {
  fetchCoachProgressFromDb,
  saveCoachProgressToDb,
} from "@/lib/coaches/persistence";
import type { StudyQuizOutput } from "@/lib/coaches/schemas";

const SUBJECTS = [
  "Computer Science",
  "Mathematics",
  "Physics",
  "Biology",
  "Economics",
  "History",
];

export function StudyStudio({
  userId,
  onContextChange,
}: {
  userId?: string;
  onContextChange: (ctx: string) => void;
}) {
  const [subject, setSubject] = useState("Computer Science");
  const [topic, setTopic] = useState("Graph algorithms & BFS/DFS");
  const [level, setLevel] = useState("Intermediate");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [quiz, setQuiz] = useState<StudyQuizOutput | null>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [stats, setStats] = useState<{ quizzesCompleted: number; totalCorrect: number }>(
    () =>
      getCoachProgress("study", { quizzesCompleted: 0, totalCorrect: 0 }, userId)
  );

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    async function syncProgress() {
      const dbStats = await fetchCoachProgressFromDb<{
        quizzesCompleted: number;
        totalCorrect: number;
      }>("study", "quiz_stats", { quizzesCompleted: 0, totalCorrect: 0 });
      if (!cancelled && dbStats.quizzesCompleted > 0) {
        setStats((prev) =>
          dbStats.quizzesCompleted >= prev.quizzesCompleted ? dbStats : prev
        );
      }
    }
    void syncProgress();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  async function generateQuiz() {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/coaches/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          coachSlug: "study",
          mode: "quiz",
          input: { subject, topic, level },
        }),
      });
      const payload = (await res.json().catch(() => null)) as {
        data?: StudyQuizOutput;
        error?: string;
      } | null;
      if (!res.ok || !payload?.data) {
        setError(payload?.error ?? "Unable to generate study session.");
        return;
      }
      setQuiz(payload.data);
      setAnswers({});
      onContextChange(`Studying ${subject}: ${topic}`);
    } catch {
      setError("Network error while generating study quiz.");
    } finally {
      setLoading(false);
    }
  }

  function selectOption(qIdx: number, optIdx: number) {
    if (answers[qIdx] !== undefined || !quiz) return;
    const next = { ...answers, [qIdx]: optIdx };
    setAnswers(next);

    if (Object.keys(next).length === quiz.questions.length) {
      const score = quiz.questions.reduce(
        (sum, q, idx) => sum + (next[idx] === q.correctIndex ? 1 : 0),
        0
      );
      const nextStats = {
        quizzesCompleted: stats.quizzesCompleted + 1,
        totalCorrect: stats.totalCorrect + score,
      };
      setStats(nextStats);
      saveCoachProgress("study", nextStats, userId);
      void saveCoachProgressToDb("study", "quiz_stats", nextStats);
    }
  }

  return (
    <div className="space-y-6">
      <div className="nexora-card space-y-5 p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold">
            Subject &amp; Active Recall Lab
          </h2>
          <span className="rounded-md border border-[var(--badge-border)] bg-[var(--badge-bg)] px-2.5 py-0.5 font-mono text-xs font-medium text-[var(--badge-text)]">
            {stats.quizzesCompleted} quizzes · {stats.totalCorrect} correct
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {SUBJECTS.map((sub) => (
            <button
              key={sub}
              type="button"
              onClick={() => setSubject(sub)}
              aria-pressed={subject === sub}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                subject === sub
                  ? "border-[var(--badge-border)] bg-[var(--badge-bg)] text-[var(--badge-text)]"
                  : "border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text)]"
              }`}
            >
              {sub}
            </button>
          ))}
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5 sm:col-span-2">
            <label
              htmlFor="study-topic"
              className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]"
            >
              Topic to Master
            </label>
            <Input
              id="study-topic"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g., Linear Algebra Eigenvalues, Cellular Respiration..."
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="study-level"
              className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]"
            >
              Level
            </label>
            <Dropdown
              id="study-level"
              value={level}
              onChange={(e) => setLevel(e.target.value)}
            >
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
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

        <Button
          variant="primary"
          onClick={generateQuiz}
          loading={loading}
          disabled={!topic.trim()}
        >
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          Generate Concept Guide &amp; Quiz
        </Button>
      </div>

      {quiz && (
        <div className="nexora-card space-y-5 p-6">
          <div className="space-y-2 border-b border-[var(--border)] pb-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 font-display text-lg font-bold">
                <GraduationCap className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                {quiz.topic}
              </h3>
              <SaveCoachItemButton
                coachSlug="study"
                itemType="study_note"
                title={quiz.topic}
                content={quiz}
                label="Save guide"
              />
            </div>
            <p className="text-sm leading-relaxed text-[var(--text-muted)]">
              {quiz.overview}
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              {quiz.keyConcepts.map((concept) => (
                <span
                  key={concept}
                  className="rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 py-0.5 text-xs text-[var(--text)]"
                >
                  {concept}
                </span>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            {quiz.questions.map((q, qIdx) => {
              const selected = answers[qIdx];
              const answered = selected !== undefined;
              return (
                <div
                  key={qIdx}
                  className="space-y-3 rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] p-4"
                >
                  <p className="text-sm font-bold text-[var(--text)]">
                    {qIdx + 1}. {q.prompt}
                  </p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {q.options.map((opt, optIdx) => {
                      const isCorrect = optIdx === q.correctIndex;
                      const isPicked = optIdx === selected;
                      let style =
                        "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-hover)]";
                      if (answered) {
                        if (isCorrect) {
                          style = "border-[var(--success)] bg-[var(--success-soft)]";
                        } else if (isPicked) {
                          style = "border-[var(--danger)] bg-[var(--danger-soft)]";
                        }
                      }
                      return (
                        <button
                          key={optIdx}
                          type="button"
                          disabled={answered}
                          onClick={() => selectOption(qIdx, optIdx)}
                          className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-xs font-medium transition ${style}`}
                        >
                          <span>{opt}</span>
                          {answered && isCorrect && (
                            <CheckCircle2
                              className="h-4 w-4 shrink-0 text-[var(--success)]"
                              aria-hidden="true"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                  {answered && (
                    <p className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3 text-xs text-[var(--text-muted)]">
                      <strong className="text-[var(--accent)]">Explanation:</strong>{" "}
                      {q.explanation}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
