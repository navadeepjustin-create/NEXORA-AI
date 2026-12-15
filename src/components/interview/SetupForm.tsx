"use client";

import { ArrowRight, Clock, PlayCircle, RotateCcw, Sparkles } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { GradientText } from "@/components/ui/GradientText";
import { useToast } from "@/components/ui/Toast";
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
  const { pushToast } = useToast();
  const [role, setRole] = useState<InterviewRole>("Full-stack");
  const [difficulty, setDifficulty] = useState<InterviewDifficulty>("Medium");
  const [questionCount, setQuestionCount] = useState<QuestionCount>(5);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function startInterview() {
    if (loading) return;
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
        const message =
          payload?.error ??
          "Could not start your interview session. Please try again.";
        setError(message);
        pushToast(message, "error");
        return;
      }

      pushToast("Interview room ready", "success");
      router.push(`/interview/${payload.sessionId}`);
    } catch {
      const message = "Network error while starting session. Please try again.";
      setError(message);
      pushToast(message, "error");
    } finally {
      setLoading(false);
    }
  }

  async function handleStart(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await startInterview();
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
            Interview Coach
          </p>
          <h1 className="font-display text-3xl font-extrabold tracking-tight">
            Configure your{" "}
            <GradientText animated={false}>mock round</GradientText>
          </h1>
          <p className="text-sm text-[var(--text-muted)]">
            Choose your target engineering role, difficulty, and session length.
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
        <section className="nexora-card space-y-3 border-[var(--border-strong)] p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold">
              Unfinished interviews
            </h2>
            <span className="text-xs text-[var(--text-muted)]">
              Resume where you left off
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
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-[var(--btn-primary-bg)] px-3 py-1.5 text-xs font-medium text-[var(--btn-primary-text)] transition hover:bg-[var(--btn-primary-hover)]"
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
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--danger)]/40 bg-[var(--danger-soft)] p-4 text-sm"
        >
          <p className="text-[var(--text)]">{error}</p>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            loading={loading}
            onClick={() => void startInterview()}
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Try again
          </Button>
        </div>
      )}

      <form onSubmit={handleStart} className="space-y-8">
        <fieldset className="space-y-3">
          <legend className="font-display text-base font-bold">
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
                  className={`rounded-2xl border p-4 text-left transition ${
                    selected
                      ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                      : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-hover)] hover:bg-[var(--surface-hover)]"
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
            <legend className="font-display text-base font-bold">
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
                    className={`flex w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 text-left transition ${
                      selected
                        ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                        : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-hover)] hover:bg-[var(--surface-hover)]"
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
            <legend className="font-display text-base font-bold">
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
                    className={`flex w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 text-left transition ${
                      selected
                        ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                        : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-hover)] hover:bg-[var(--surface-hover)]"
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
              3-minute skippable timer per question · Text or voice input
            </span>
          </div>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            loading={loading}
            disabled={!rateLimit.allowed}
          >
            {loading ? (
              "Generating questions..."
            ) : (
              <>
                Start Interview
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
