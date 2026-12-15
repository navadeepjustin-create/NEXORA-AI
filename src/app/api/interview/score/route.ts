import { NextResponse, type NextRequest } from "next/server";
import { EnvValidationError, getServerEnv } from "@/lib/env";
import {
  GeminiServiceError,
  scoreInterviewAnswer,
} from "@/lib/gemini/client";
import { readBoundedJsonBody } from "@/lib/http/request";
import { scoreAnswerRequestSchema } from "@/lib/interview/schemas";
import { consumeEndpointQuota } from "@/lib/rate-limit";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const maxDuration = 60;

export async function POST(request: NextRequest) {
  try {
    getServerEnv();
  } catch (error) {
    if (error instanceof EnvValidationError) {
      return NextResponse.json(
        { error: error.message, missing: error.missing },
        { status: 503 }
      );
    }
    throw error;
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json(
      { error: "Please sign in to submit your answer." },
      { status: 401 }
    );
  }

  const bodyResult = await readBoundedJsonBody(request, 32768);
  if (!bodyResult.ok) {
    return bodyResult.response;
  }

  const parsed = scoreAnswerRequestSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ?? "Invalid answer submission payload.",
      },
      { status: 400 }
    );
  }

  const { sessionId, position, answer } = parsed.data;

  const { data: session, error: sessionError } = await supabase
    .from("sessions")
    .select("id, user_id, role, difficulty, question_count, status, questions")
    .eq("id", sessionId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (sessionError || !session) {
    return NextResponse.json(
      { error: "Interview session not found." },
      { status: 404 }
    );
  }

  const questions = Array.isArray(session.questions) ? session.questions : [];
  const question = questions[position - 1];

  if (position > session.question_count || typeof question !== "string") {
    return NextResponse.json(
      { error: "Invalid question position for this session." },
      { status: 400 }
    );
  }

  try {
    const quota = await consumeEndpointQuota(
      supabase,
      user.id,
      "interview_score"
    );
    if (!quota.allowed) {
      return NextResponse.json({ error: quota.message }, { status: 429 });
    }
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Could not verify scoring quota.",
      },
      { status: 500 }
    );
  }

  let feedback;
  try {
    feedback = await scoreInterviewAnswer({
      role: session.role,
      difficulty: session.difficulty,
      question,
      answer,
    });
  } catch (error) {
    if (error instanceof GeminiServiceError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode }
      );
    }
    return NextResponse.json(
      {
        error:
          "The AI coach couldn't score your answer right now. Your response has been kept—please try again.",
      },
      { status: 502 }
    );
  }

  const { error: upsertError } = await supabase.from("answers").upsert(
    {
      session_id: session.id,
      user_id: user.id,
      position,
      question,
      answer,
      score: feedback.score,
      feedback,
    },
    { onConflict: "session_id,position" }
  );

  if (upsertError) {
    return NextResponse.json(
      { error: "Failed to save your feedback. Please try again." },
      { status: 500 }
    );
  }

  const { data: allAnswers, error: answersFetchError } = await supabase
    .from("answers")
    .select("position, score")
    .eq("session_id", session.id)
    .eq("user_id", user.id);

  if (answersFetchError) {
    return NextResponse.json(
      { error: "Answer scored, but failed to check session progress." },
      { status: 500 }
    );
  }

  const answeredCount = allAnswers?.length ?? 0;
  const completed = answeredCount >= session.question_count;
  let overallScore: number | null = null;

  if (completed && allAnswers && allAnswers.length > 0) {
    const sum = allAnswers.reduce((acc, item) => acc + item.score, 0);
    overallScore = Math.round((sum / allAnswers.length) * 10) / 10;

    await supabase
      .from("sessions")
      .update({
        status: "completed",
        overall_score: overallScore,
        completed_at: new Date().toISOString(),
      })
      .eq("id", session.id)
      .eq("user_id", user.id);
  }

  return NextResponse.json({
    feedback,
    completed,
    overallScore,
    answeredCount,
    questionCount: session.question_count,
  });
}
