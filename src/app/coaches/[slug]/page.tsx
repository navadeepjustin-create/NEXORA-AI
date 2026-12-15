import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { CoachWorkspaceClient } from "@/components/coaches/CoachWorkspaceClient";
import { EnvBanner } from "@/components/common/EnvBanner";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { Skeleton } from "@/components/ui/States";
import { getCoachBySlug } from "@/lib/coaches/catalog";
import { validateServerEnv } from "@/lib/env";
import { checkUserDailySessionLimit } from "@/lib/interview/rate-limit";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const coach = getCoachBySlug(slug);
  return {
    title: coach ? coach.name : "AI Coach",
  };
}

async function CoachSlugContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const coach = getCoachBySlug(slug);
  if (!coach) {
    notFound();
  }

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
    redirect(`/login?next=${encodeURIComponent(`/coaches/${slug}`)}`);
  }

  if (coach.slug === "interview") {
    const [rateLimit, inProgressRes] = await Promise.all([
      checkUserDailySessionLimit(supabase, user.id),
      supabase
        .from("sessions")
        .select("id, role, difficulty, question_count, created_at")
        .eq("user_id", user.id)
        .eq("status", "in_progress")
        .order("created_at", { ascending: false })
        .limit(3),
    ]);

    return (
      <CoachWorkspaceClient
        coach={coach}
        userId={user.id}
        interviewSetupProps={{
          rateLimit,
          inProgressSessions: inProgressRes.data ?? [],
        }}
      />
    );
  }

  return <CoachWorkspaceClient coach={coach} userId={user.id} />;
}

export default function CoachSlugPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <WorkspaceShell>
      <Suspense
        fallback={
          <div className="space-y-6 px-4 py-8 sm:px-6">
            <Skeleton className="h-20 w-full" />
            <div className="grid gap-6 xl:grid-cols-12">
              <Skeleton className="h-96 xl:col-span-7" />
              <Skeleton className="h-96 xl:col-span-5" />
            </div>
          </div>
        }
      >
        <CoachSlugContent params={params} />
      </Suspense>
    </WorkspaceShell>
  );
}
