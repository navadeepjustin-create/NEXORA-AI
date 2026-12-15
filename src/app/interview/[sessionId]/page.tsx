import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { EnvBanner } from "@/components/common/EnvBanner";
import { InterviewRoom } from "@/components/interview/InterviewRoom";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { Skeleton } from "@/components/ui/States";
import { validateServerEnv } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Interview Room",
};

async function InterviewContent({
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
    redirect(`/login?next=${encodeURIComponent(`/interview/${sessionId}`)}`);
  }

  const { data: session } = await supabase
    .from("sessions")
    .select("id, user_id, role, difficulty, question_count, status, questions")
    .eq("id", sessionId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!session) {
    notFound();
  }

  if (session.status === "completed") {
    redirect(`/results/${session.id}`);
  }

  const { data: answers } = await supabase
    .from("answers")
    .select("position, answer, feedback")
    .eq("session_id", session.id)
    .eq("user_id", user.id)
    .order("position", { ascending: true });

  const questions = Array.isArray(session.questions) ? session.questions : [];
  if (questions.length === 0) {
    notFound();
  }

  const existingAnswers = answers ?? [];
  if (existingAnswers.length >= session.question_count) {
    redirect(`/results/${session.id}`);
  }

  return (
    <InterviewRoom
      sessionId={session.id}
      role={session.role}
      difficulty={session.difficulty}
      questions={questions}
      initialAnswers={existingAnswers}
    />
  );
}

export default function InterviewPage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  return (
    <WorkspaceShell>
      <Suspense
        fallback={
          <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
            <Skeleton className="h-12 w-56" />
            <Skeleton className="h-36 w-full" />
            <Skeleton className="h-56 w-full" />
          </div>
        }
      >
        <InterviewContent params={params} />
      </Suspense>
    </WorkspaceShell>
  );
}
