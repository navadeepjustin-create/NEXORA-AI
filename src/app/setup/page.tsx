import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { EnvBanner } from "@/components/common/EnvBanner";
import { SetupForm } from "@/components/interview/SetupForm";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { Skeleton } from "@/components/ui/States";
import { validateServerEnv } from "@/lib/env";
import { checkUserDailySessionLimit } from "@/lib/interview/rate-limit";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Interview Setup",
};

async function SetupContent() {
  if (!validateServerEnv().ok) {
    return (
      <div className="px-4 py-8 sm:px-6">
        <EnvBanner />
      </div>
    );
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/setup");
  }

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
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-2">
      <SetupForm
        rateLimit={rateLimit}
        inProgressSessions={inProgressRes.data ?? []}
      />
    </div>
  );
}

export default function SetupPage() {
  return (
    <WorkspaceShell>
      <Suspense
        fallback={
          <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
            <Skeleton className="h-12 w-64" />
            <Skeleton className="h-72 w-full" />
          </div>
        }
      >
        <SetupContent />
      </Suspense>
    </WorkspaceShell>
  );
}
