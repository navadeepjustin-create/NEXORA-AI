import {
  ArrowLeft,
  CheckCircle2,
  Lightbulb,
  AlertCircle,
  PlayCircle,
  PlusCircle,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { EnvBanner } from "@/components/common/EnvBanner";
import { validateServerEnv } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { AnswerFeedback } from "@/types/database";

export const metadata: Metadata = {
  title: "Interview Results",
  robots: {
    index: false,
    follow: false,
  },
};

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

async function ResultsContent({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  if (!validateServerEnv().ok) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <EnvBanner />
      </div>
    );
  }

  const { sessionId } = await params;
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/login?next=${encodeURIComponent(`/results/${sessionId}`)}`);
  }

  const [{ data: session }, { data: answers }] = await Promise.all([
    supabase
      .from("sessions")
      .select(
        "id, user_id, role, difficulty, question_count, status, overall_score, created_at, completed_at"
      )
      .eq("id", sessionId)
      .eq("user_id", user.id)
      .maybeSingle(),
    supabase
      .from("answers")
      .select("id, position, question, answer, score, feedback, created_at")
      .eq("session_id", sessionId)
      .eq("user_id", user.id)
      .order("position", { ascending: true }),
  ]);

  if (!session) {
    notFound();
  }

  const answerRows = answers ?? [];
  const computedAverage =
    answerRows.length > 0
      ? Math.round(
          (answerRows.reduce((sum, item) => sum + item.score, 0) /
            answerRows.length) *
            10
        ) / 10
      : null;
  const displayScore =
    session.overall_score !== null
      ? Math.round(Number(session.overall_score) * 10) / 10
      : computedAverage;

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-muted)] transition hover:text-[var(--text)]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Dashboard
        </Link>

        <div className="flex flex-wrap gap-2">
          {session.status === "in_progress" && (
            <Link
              href={`/interview/${session.id}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--accent)] bg-[var(--accent-soft)] px-4 py-2 text-sm font-semibold text-[var(--accent)] transition hover:opacity-90"
            >
              <PlayCircle className="h-4 w-4" aria-hidden="true" />
              Resume Session
            </Link>
          )}
          <Link
            href="/setup"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[var(--accent-strong)]"
          >
            <PlusCircle className="h-4 w-4" aria-hidden="true" />
            New Interview
          </Link>
        </div>
      </div>

      <section className="coach-card flex flex-col justify-between gap-6 p-6 sm:flex-row sm:items-center">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
            <span className="rounded-md bg-[var(--accent-soft)] px-2.5 py-1 text-[var(--accent)]">
              {session.role}
            </span>
            <span className="rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 py-1">
              {session.difficulty}
            </span>
            <span className="rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[var(--text-muted)]">
              {answerRows.length} / {session.question_count} answered
            </span>
          </div>
          <h1 className="font-display text-2xl font-bold sm:text-3xl">
            Session Feedback Report
          </h1>
          <p className="text-xs text-[var(--text-muted)]">
            {session.completed_at
              ? `Completed ${formatDate(session.completed_at)}`
              : `Started ${formatDate(session.created_at)}`}
          </p>
        </div>

        <div className="flex flex-col items-start rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] px-6 py-4 sm:items-end">
          <span className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
            Overall Score
          </span>
          <span className="mt-1 font-mono text-3xl font-extrabold text-[var(--text)]">
            {displayScore !== null ? `${displayScore} / 10` : "—"}
          </span>
        </div>
      </section>

      {answerRows.length === 0 ? (
        <div className="coach-card p-8 text-center">
          <p className="text-sm text-[var(--text-muted)]">
            No answers have been submitted in this session yet.
          </p>
          <Link
            href={`/interview/${session.id}`}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-white"
          >
            Continue Interview
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {answerRows.map((item) => {
            const fb = item.feedback as AnswerFeedback;
            return (
              <article key={item.id} className="coach-card space-y-5 p-6">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border)] pb-4">
                  <div className="space-y-1">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                      Question {item.position}
                    </span>
                    <h2 className="font-display text-base font-bold sm:text-lg">
                      {item.question}
                    </h2>
                  </div>
                  <span
                    className={`shrink-0 rounded-xl px-3.5 py-1.5 font-mono text-sm font-bold ${
                      item.score >= 8
                        ? "bg-[var(--success-soft)] text-[var(--success)]"
                        : item.score >= 5
                        ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                        : "bg-[var(--warning-soft)] text-[var(--warning)]"
                    }`}
                  >
                    {item.score} / 10
                  </span>
                </div>

                <div className="space-y-1.5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Your Answer
                  </p>
                  <p className="whitespace-pre-line rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4 text-sm leading-relaxed text-[var(--text)]">
                    {item.answer}
                  </p>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--success)]">
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      Strengths
                    </h3>
                    <ul className="space-y-2 text-sm">
                      {(fb?.strengths ?? []).map((strength, idx) => (
                        <li
                          key={idx}
                          className="rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] p-3"
                        >
                          {strength}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-2">
                    <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--warning)]">
                      <AlertCircle className="h-4 w-4" aria-hidden="true" />
                      Improvements
                    </h3>
                    <ul className="space-y-2 text-sm">
                      {(fb?.improvements ?? []).map((improvement, idx) => (
                        <li
                          key={idx}
                          className="rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] p-3"
                        >
                          {improvement}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {fb?.idealAnswer && (
                  <div className="space-y-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4">
                    <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                      <Lightbulb className="h-4 w-4" aria-hidden="true" />
                      Ideal Model Answer
                    </h3>
                    <p className="whitespace-pre-line text-sm leading-relaxed text-[var(--text)]">
                      {fb.idealAnswer}
                    </p>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function ResultsPage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6">
          <div className="h-28 animate-pulse rounded-2xl border border-[var(--border)] bg-[var(--surface)]" />
          <div className="h-64 animate-pulse rounded-2xl border border-[var(--border)] bg-[var(--surface)]" />
        </div>
      }
    >
      <ResultsContent params={params} />
    </Suspense>
  );
}
