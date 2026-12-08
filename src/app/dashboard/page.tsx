import {
  Award,
  BarChart3,
  Clock,
  PlayCircle,
  PlusCircle,
  TrendingUp,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { EnvBanner } from "@/components/common/EnvBanner";
import { DashboardCharts } from "@/components/dashboard/DashboardCharts";
import { DeleteSessionButton } from "@/components/dashboard/DeleteSessionButton";
import {
  buildAverageByRoleSeries,
  buildScoreOverTimeSeries,
  computeDashboardSummary,
} from "@/lib/dashboard/analytics";
import { validateServerEnv } from "@/lib/env";
import { checkUserDailySessionLimit } from "@/lib/interview/rate-limit";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Dashboard",
};

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

async function DashboardContent() {
  if (!validateServerEnv().ok) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <EnvBanner />
      </div>
    );
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/dashboard");
  }

  const [{ data: sessions }, rateLimit] = await Promise.all([
    supabase
      .from("sessions")
      .select(
        "id, user_id, role, difficulty, question_count, status, overall_score, created_at, completed_at"
      )
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    checkUserDailySessionLimit(supabase, user.id),
  ]);

  const allSessions = sessions ?? [];
  const summary = computeDashboardSummary(allSessions);
  const scoreSeries = buildScoreOverTimeSeries(allSessions);
  const roleAverages = buildAverageByRoleSeries(allSessions);

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight">
            Interview Dashboard
          </h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Track your progress across roles, resume unfinished sessions, and
            revisit AI coaching reports.
          </p>
        </div>

        <Link
          href="/setup"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--accent-strong)]"
        >
          <PlusCircle className="h-4 w-4" aria-hidden="true" />
          New Interview
        </Link>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="coach-card space-y-1 p-5">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Completed Sessions</span>
            <BarChart3 className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
          </div>
          <p className="font-mono text-2xl font-bold">{summary.totalCompleted}</p>
        </div>

        <div className="coach-card space-y-1 p-5">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Average Score</span>
            <TrendingUp className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
          </div>
          <p className="font-mono text-2xl font-bold">
            {summary.averageScore !== null ? `${summary.averageScore} / 10` : "—"}
          </p>
        </div>

        <div className="coach-card space-y-1 p-5">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Best Session</span>
            <Award className="h-4 w-4 text-[var(--success)]" aria-hidden="true" />
          </div>
          <p className="font-mono text-2xl font-bold">
            {summary.bestScore !== null ? `${summary.bestScore} / 10` : "—"}
          </p>
        </div>

        <div className="coach-card space-y-1 p-5">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Daily Allowance</span>
            <Clock className="h-4 w-4 text-[var(--text-muted)]" aria-hidden="true" />
          </div>
          <p className="font-mono text-2xl font-bold">
            {rateLimit.used} / {rateLimit.limit}
          </p>
        </div>
      </section>

      {allSessions.length === 0 ? (
        <section className="coach-card flex flex-col items-center justify-center space-y-4 px-6 py-14 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
            <BarChart3 className="h-6 w-6" aria-hidden="true" />
          </div>
          <div className="max-w-md space-y-1.5">
            <h2 className="font-display text-xl font-bold">
              No practice sessions yet
            </h2>
            <p className="text-sm text-[var(--text-muted)]">
              Complete your first AI interview round to unlock score trends over
              time, role breakdowns, and personalized model answers.
            </p>
          </div>
          <Link
            href="/setup"
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--accent-strong)]"
          >
            <PlusCircle className="h-4 w-4" aria-hidden="true" />
            Start First Interview
          </Link>
        </section>
      ) : (
        <>
          <DashboardCharts
            scoreSeries={scoreSeries}
            roleAverages={roleAverages}
          />

          <section className="coach-card overflow-hidden">
            <div className="border-b border-[var(--border)] px-5 py-4 sm:px-6">
              <h2 className="font-display text-base font-bold">
                Past &amp; Active Sessions
              </h2>
            </div>

            <div className="divide-y divide-[var(--border)]">
              {allSessions.map((session) => {
                const isCompleted = session.status === "completed";
                return (
                  <div
                    key={session.id}
                    className="flex flex-col justify-between gap-3 px-5 py-4 sm:flex-row sm:items-center sm:px-6"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display text-sm font-bold">
                          {session.role}
                        </span>
                        <span className="rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-2 py-0.5 text-xs">
                          {session.difficulty}
                        </span>
                        <span
                          className={`rounded-md px-2 py-0.5 text-xs font-medium ${
                            isCompleted
                              ? "bg-[var(--success-soft)] text-[var(--success)]"
                              : "bg-[var(--warning-soft)] text-[var(--warning)]"
                          }`}
                        >
                          {isCompleted ? "Completed" : "In progress"}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--text-muted)]">
                        {session.question_count} questions ·{" "}
                        {formatDate(session.completed_at ?? session.created_at)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      {isCompleted && session.overall_score !== null && (
                        <span className="rounded-lg bg-[var(--accent-soft)] px-3 py-1 font-mono text-sm font-bold text-[var(--accent)]">
                          {Math.round(Number(session.overall_score) * 10) / 10} /
                          10
                        </span>
                      )}

                      {isCompleted ? (
                        <Link
                          href={`/results/${session.id}`}
                          className="rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-3.5 py-1.5 text-xs font-semibold transition hover:bg-[var(--surface-hover)]"
                        >
                          View Results
                        </Link>
                      ) : (
                        <Link
                          href={`/interview/${session.id}`}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[var(--accent-strong)]"
                        >
                          <PlayCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          Resume
                        </Link>
                      )}

                      <DeleteSessionButton sessionId={session.id} />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </>
      )}
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6">
          <div className="h-10 w-64 animate-pulse rounded-lg bg-[var(--surface)]" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="h-24 animate-pulse rounded-2xl border border-[var(--border)] bg-[var(--surface)]" />
            <div className="h-24 animate-pulse rounded-2xl border border-[var(--border)] bg-[var(--surface)]" />
            <div className="h-24 animate-pulse rounded-2xl border border-[var(--border)] bg-[var(--surface)]" />
            <div className="h-24 animate-pulse rounded-2xl border border-[var(--border)] bg-[var(--surface)]" />
          </div>
          <div className="h-64 animate-pulse rounded-2xl border border-[var(--border)] bg-[var(--surface)]" />
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
