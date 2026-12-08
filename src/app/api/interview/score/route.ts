import { NextResponse, type NextRequest } from "next/server";
import { EnvValidationError, getServerEnv } from "@/lib/env";
import { scoreInterviewAnswer } from "@/lib/gemini/client";
import { scoreAnswerRequestSchema } from "@/lib/interview/schemas";
import { createSupabaseServerClient } from "@/lib/supabase/server";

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

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const parsed = scoreAnswerRequestSchema.safeParse(body);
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

  let feedback;
  try {
    feedback = await scoreInterviewAnswer({
      role: session.role,
      difficulty: session.difficulty,
      question,
      answer,
    });
  } catch {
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
