import {
  Award,
  BarChart3,
  BookmarkCheck,
  Clock,
  MessageSquare,
  PlayCircle,
  PlusCircle,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { EnvBanner } from "@/components/common/EnvBanner";
import { DashboardCharts } from "@/components/dashboard/DashboardCharts";
import { DashboardCoachHub } from "@/components/dashboard/DashboardCoachHub";
import { DeleteSessionButton } from "@/components/dashboard/DeleteSessionButton";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { buttonClasses } from "@/components/ui/Button";
import { EmptyState, Skeleton } from "@/components/ui/States";
import { getCoachBySlug } from "@/lib/coaches/catalog";
import {
  buildAverageByRoleSeries,
  buildCoachActivitySeries,
  buildRecentCoachesFromDb,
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

function getGreetingName(email?: string): string {
  if (!email) return "Creator";
  const local = email.split("@")[0] ?? "Creator";
  return local.charAt(0).toUpperCase() + local.slice(1);
}

async function DashboardContent() {
  if (!validateServerEnv().ok) {
    return (
      <div className="px-4 py-10 sm:px-6">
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

  const [
    { data: profile },
    { data: sessions },
    { data: conversationsRaw },
    { data: progressRaw },
    { data: savedRaw },
    rateLimit,
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("display_name")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("sessions")
      .select(
        "id, user_id, role, difficulty, question_count, status, overall_score, created_at, completed_at"
      )
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("coach_conversations")
      .select("id, coach_type, title, updated_at, archived")
      .eq("user_id", user.id)
      .eq("archived", false)
      .order("updated_at", { ascending: false })
      .limit(20),
    supabase
      .from("coach_progress")
      .select("id, coach_type, progress_type, progress_data, updated_at")
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false }),
    supabase
      .from("saved_items")
      .select("id, coach_type, item_type, title, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(12),
    checkUserDailySessionLimit(supabase, user.id),
  ]);

  const allSessions = sessions ?? [];
  const conversations = conversationsRaw ?? [];
  const progressRows = progressRaw ?? [];
  const savedItems = savedRaw ?? [];
  const inProgress = allSessions.filter((s) => s.status === "in_progress");
  const summary = computeDashboardSummary(allSessions);
  const scoreSeries = buildScoreOverTimeSeries(allSessions);
  const roleAverages = buildAverageByRoleSeries(allSessions);
  const coachActivity = buildCoachActivitySeries(
    allSessions,
    conversations,
    savedItems
  );
  const dbRecentCoaches = buildRecentCoachesFromDb(
    allSessions,
    conversations,
    savedItems
  );
  const totalCoachingSessions = allSessions.length + conversations.length;
  const greetingName =
    profile?.display_name?.trim() || getGreetingName(user.email);

  return (
    <div className="space-y-10 px-4 py-8 sm:px-6 lg:px-2">
      {/* Greeting Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
            NEXORA Command Center
          </p>
          <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
            Welcome back, {greetingName}
          </h1>
          <p className="text-sm text-[var(--text-muted)]">
            Jump back into your active sessions, launch any of the 10 AI coaches,
            and review your analytics.
          </p>
        </div>

        <Link
          href="/setup"
          className={buttonClasses({ variant: "primary", size: "md" })}
        >
          <PlusCircle className="h-4 w-4" aria-hidden="true" />
          New Mock Interview
        </Link>
      </div>

      {/* Activity Overview & Progress Stats */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="nexora-card space-y-1.5 p-5">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Total Coaching Sessions</span>
            <Sparkles className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
          </div>
          <p className="font-mono text-2xl font-bold">{totalCoachingSessions}</p>
          <p className="text-[11px] text-[var(--text-muted)]">
            {allSessions.length} interviews · {conversations.length} chats
          </p>
        </div>

        <div className="nexora-card space-y-1.5 p-5">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Interview Performance</span>
            <TrendingUp className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
          </div>
          <p className="font-mono text-2xl font-bold">
            {summary.averageScore !== null ? `${summary.averageScore} / 10` : "—"}
          </p>
          <p className="text-[11px] text-[var(--text-muted)]">
            {summary.bestScore !== null
              ? `Best: ${summary.bestScore} / 10 (${summary.totalCompleted} scored)`
              : "Complete an interview to score"}
          </p>
        </div>

        <div className="nexora-card space-y-1.5 p-5">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Library &amp; Milestones</span>
            <Award className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
          </div>
          <p className="font-mono text-2xl font-bold">{savedItems.length}</p>
          <p className="text-[11px] text-[var(--text-muted)]">
            {savedItems.length} saved · {progressRows.length} tracked goal
            {progressRows.length === 1 ? "" : "s"}
          </p>
        </div>

        <div className="nexora-card space-y-1.5 p-5">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>24h Interview Allowance</span>
            <Clock className="h-4 w-4 text-[var(--text-muted)]" aria-hidden="true" />
          </div>
          <p className="font-mono text-2xl font-bold">
            {rateLimit.used} / {rateLimit.limit}
          </p>
          <p className="text-[11px] text-[var(--text-muted)]">
            {rateLimit.remaining} remaining today
          </p>
        </div>
      </section>

      {/* Continue Your Sessions (Interviews & Active Coach Conversations) */}
      {(inProgress.length > 0 || conversations.length > 0) && (
        <section className="nexora-card space-y-4 border-[var(--border-strong)] p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold">
              Continue your sessions
            </h2>
            <span className="text-xs font-medium text-[var(--accent)]">
              {inProgress.length + conversations.length} active
            </span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {inProgress.map((session) => (
              <div
                key={session.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] p-3.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold">
                    {session.role} · {session.difficulty}
                  </p>
                  <p className="text-xs text-[var(--text-muted)]">
                    Interview · {session.question_count} questions ·{" "}
                    {formatDate(session.created_at)}
                  </p>
                </div>
                <Link
                  href={`/interview/${session.id}`}
                  className={buttonClasses({ variant: "primary", size: "sm" })}
                >
                  <PlayCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  Resume
                </Link>
              </div>
            ))}

            {conversations.slice(0, 6).map((conv) => {
              const coachDef = getCoachBySlug(conv.coach_type);
              return (
                <div
                  key={conv.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] p-3.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold">
                      {coachDef?.name ?? conv.coach_type}
                    </p>
                    <p className="truncate text-xs text-[var(--text-muted)]">
                      {conv.title} · {formatDate(conv.updated_at)}
                    </p>
                  </div>
                  <Link
                    href={`/coaches/${conv.coach_type}`}
                    className={buttonClasses({ variant: "secondary", size: "sm" })}
                  >
                    <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                    Continue
                  </Link>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Coach Search, Recently Used, Featured/All Coaches */}
      <DashboardCoachHub
        userId={user.id}
        dbRecentCoaches={dbRecentCoaches}
      />

      {/* Saved Coach Library & Learning Progress */}
      {savedItems.length > 0 && (
        <section className="nexora-card space-y-4 p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BookmarkCheck className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
              <h2 className="font-display text-base font-bold">
                Recently Saved Coach Resources
              </h2>
            </div>
            <Link
              href="/coaches"
              className="text-xs font-medium text-[var(--accent)] hover:underline"
            >
              Explore coaches
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {savedItems.slice(0, 6).map((item) => {
              const def = getCoachBySlug(item.coach_type);
              return (
                <Link
                  key={item.id}
                  href={`/coaches/${item.coach_type}`}
                  className="rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] p-3.5 transition hover:border-[var(--border-hover)]"
                >
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)]">
                    {def?.name ?? item.coach_type} · {item.item_type.replace(/_/g, " ")}
                  </p>
                  <p className="mt-1 truncate text-sm font-bold text-[var(--text)]">
                    {item.title}
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                    Saved {formatDate(item.created_at)}
                  </p>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Interview Analytics & Past Sessions */}
      {allSessions.length === 0 && coachActivity.length === 0 ? (
        <EmptyState
          icon={BarChart3}
          title="No coaching activity yet"
          description="Complete a scored AI interview or start a conversation with any of our 10 coaches to unlock analytics and progress tracking."
          action={
            <Link
              href="/setup"
              className={buttonClasses({ variant: "primary", size: "md" })}
            >
              <PlusCircle className="h-4 w-4" aria-hidden="true" />
              Start First Interview
            </Link>
          }
        />
      ) : (
        <div className="space-y-6">
          <DashboardCharts
            scoreSeries={scoreSeries}
            roleAverages={roleAverages}
            coachActivity={coachActivity}
          />

          {allSessions.length > 0 && (
            <section className="nexora-card overflow-hidden">
            <div className="border-b border-[var(--border)] px-5 py-4 sm:px-6">
              <h2 className="font-display text-base font-bold">
                Interview History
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
                        <span className="rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-2 py-0.5 text-xs">
                          {session.difficulty}
                        </span>
                        <span
                          className={`rounded-lg px-2 py-0.5 text-xs font-medium ${
                            isCompleted
                              ? "bg-[var(--success-soft)] text-[var(--success)]"
                              : "border border-[var(--badge-border)] bg-[var(--badge-bg)] text-[var(--badge-text)]"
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
                        <span className="rounded-md border border-[var(--badge-border)] bg-[var(--badge-bg)] px-2.5 py-1 font-mono text-sm font-semibold tabular-nums text-[var(--badge-text)]">
                          {Math.round(Number(session.overall_score) * 10) / 10} /
                          10
                        </span>
                      )}

                      {isCompleted ? (
                        <Link
                          href={`/results/${session.id}`}
                          className={buttonClasses({
                            variant: "secondary",
                            size: "sm",
                          })}
                        >
                          View Results
                        </Link>
                      ) : (
                        <Link
                          href={`/interview/${session.id}`}
                          className={buttonClasses({
                            variant: "primary",
                            size: "sm",
                          })}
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
          )}
        </div>
      )}
    </div>
  );
}

export default function DashboardPage() {
  return (
    <WorkspaceShell>
      <Suspense
        fallback={
          <div className="space-y-6 px-4 py-8 sm:px-6">
            <Skeleton className="h-12 w-72" />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Skeleton className="h-24" />
              <Skeleton className="h-24" />
              <Skeleton className="h-24" />
              <Skeleton className="h-24" />
            </div>
            <Skeleton className="h-64" />
          </div>
        }
      >
        <DashboardContent />
      </Suspense>
    </WorkspaceShell>
  );
}
