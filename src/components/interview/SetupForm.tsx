"use client";

import { ArrowRight, Clock, Loader2, PlayCircle, Sparkles } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  DIFFICULTY_OPTIONS,
  QUESTION_COUNT_OPTIONS,
  ROLE_OPTIONS,
} from "@/lib/interview/constants";
import type { RateLimitStatus } from "@/lib/interview/rate-limit";
import type {
  InterviewDifficulty,
  InterviewRole,
  QuestionCount,
  SessionRow,
} from "@/types/database";

interface SetupFormProps {
  rateLimit: RateLimitStatus;
  inProgressSessions: Pick<
    SessionRow,
    "id" | "role" | "difficulty" | "question_count" | "created_at"
  >[];
}

export function SetupForm({ rateLimit, inProgressSessions }: SetupFormProps) {
  const router = useRouter();
  const [role, setRole] = useState<InterviewRole>("Full-stack");
  const [difficulty, setDifficulty] = useState<InterviewDifficulty>("Medium");
  const [questionCount, setQuestionCount] = useState<QuestionCount>(5);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleStart(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!rateLimit.allowed) {
      setError(rateLimit.message);
      return;
    }

    setError(null);
    setLoading(true);

    try {
      const response = await fetch("/api/interview/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role, difficulty, questionCount }),
      });

      const payload = (await response.json().catch(() => null)) as {
        sessionId?: string;
        error?: string;
      } | null;

      if (!response.ok || !payload?.sessionId) {
        setError(
          payload?.error ??
            "Could not start your interview session. Please try again."
        );
        return;
      }

      router.push(`/interview/${payload.sessionId}`);
    } catch {
      setError("Network error while starting session. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight">
            Configure your interview
          </h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Choose your target role, difficulty, and session length. Questions
            appear one at a time.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 self-start rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-medium text-[var(--text-muted)]">
          <Clock className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
          <span>
            {rateLimit.used} / {rateLimit.limit} sessions used (24h)
          </span>
        </div>
      </div>

      {inProgressSessions.length > 0 && (
        <section className="coach-card space-y-3 border-[var(--accent)]/40 bg-[var(--accent-soft)]/35 p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold">
              Unfinished interviews
            </h2>
            <span className="text-xs text-[var(--text-muted)]">
              Pick up where you left off
            </span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {inProgressSessions.map((session) => (
              <div
                key={session.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">
                    {session.role} · {session.difficulty}
                  </p>
                  <p className="text-xs text-[var(--text-muted)]">
                    {session.question_count} questions
                  </p>
                </div>
                <Link
                  href={`/interview/${session.id}`}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[var(--accent-strong)]"
                >
                  <PlayCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  Resume
                </Link>
              </div>
            ))}
          </div>
        </section>
      )}

      {!rateLimit.allowed && (
        <div
          role="alert"
          className="rounded-xl border border-[var(--warning)]/40 bg-[var(--warning-soft)] p-4 text-sm"
        >
          {rateLimit.message}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-[var(--danger)]/40 bg-[var(--danger-soft)] p-4 text-sm"
        >
          {error}
        </div>
      )}

      <form onSubmit={handleStart} className="space-y-8">
        <fieldset className="space-y-3">
          <legend className="font-display text-base font-semibold">
            1. Target role
          </legend>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {ROLE_OPTIONS.map((option) => {
              const selected = role === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setRole(option.value)}
                  aria-pressed={selected}
                  className={`rounded-xl border p-4 text-left transition ${
                    selected
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] ring-1 ring-[var(--accent)]"
                      : "border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-hover)]"
                  }`}
                >
                  <p className="font-display text-sm font-bold text-[var(--text)]">
                    {option.label}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
                    {option.tagline}
                  </p>
                </button>
              );
            })}
          </div>
        </fieldset>

        <div className="grid gap-6 md:grid-cols-2">
          <fieldset className="space-y-3">
            <legend className="font-display text-base font-semibold">
              2. Difficulty
            </legend>
            <div className="space-y-2.5">
              {DIFFICULTY_OPTIONS.map((option) => {
                const selected = difficulty === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setDifficulty(option.value)}
                    aria-pressed={selected}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition ${
                      selected
                        ? "border-[var(--accent)] bg-[var(--accent-soft)] ring-1 ring-[var(--accent)]"
                        : "border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-hover)]"
                    }`}
                  >
                    <div>
                      <p className="text-sm font-semibold">{option.label}</p>
                      <p className="text-xs text-[var(--text-muted)]">
                        {option.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <fieldset className="space-y-3">
            <legend className="font-display text-base font-semibold">
              3. Question count
            </legend>
            <div className="space-y-2.5">
              {QUESTION_COUNT_OPTIONS.map((option) => {
                const selected = questionCount === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setQuestionCount(option.value)}
                    aria-pressed={selected}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition ${
                      selected
                        ? "border-[var(--accent)] bg-[var(--accent-soft)] ring-1 ring-[var(--accent)]"
                        : "border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-hover)]"
                    }`}
                  >
                    <span className="text-sm font-semibold">
                      {option.label}
                    </span>
                    <span className="text-xs text-[var(--text-muted)]">
                      {option.estimate}
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border)] pt-6">
          <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
            <Sparkles className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
            <span>
              3-minute optional timer per question · Text or voice input
            </span>
          </div>

          <button
            type="submit"
            disabled={loading || !rateLimit.allowed}
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 transition hover:bg-[var(--accent-strong)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Generating questions...
              </>
            ) : (
              <>
                Start Interview
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
