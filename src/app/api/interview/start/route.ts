import { NextResponse, type NextRequest } from "next/server";
import { EnvValidationError, getServerEnv } from "@/lib/env";
import {
  GeminiServiceError,
  generateInterviewQuestions,
} from "@/lib/gemini/client";
import { readBoundedJsonBody } from "@/lib/http/request";
import { checkUserDailySessionLimit } from "@/lib/interview/rate-limit";
import { startInterviewSchema } from "@/lib/interview/schemas";
import { consumeEndpointQuota } from "@/lib/rate-limit";
import { ensureProfileAndPreferences } from "@/lib/supabase/auth-callback";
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
      { error: "Please sign in to start an interview session." },
      { status: 401 }
    );
  }

  const bodyResult = await readBoundedJsonBody(request, 16384);
  if (!bodyResult.ok) {
    return bodyResult.response;
  }

  const parsed = startInterviewSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid interview configuration.",
        issues: parsed.error.issues,
      },
      { status: 400 }
    );
  }

  const { role, difficulty, questionCount } = parsed.data;

  await ensureProfileAndPreferences(supabase, user.id);

  let rateLimit;
  try {
    rateLimit = await checkUserDailySessionLimit(supabase, user.id);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: rateLimit.message, rateLimit },
        { status: 429 }
      );
    }

    const quota = await consumeEndpointQuota(
      supabase,
      user.id,
      "interview_start"
    );
    if (!quota.allowed) {
      return NextResponse.json(
        { error: quota.message, rateLimit: quota },
        { status: 429 }
      );
    }
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Could not verify daily session limit.",
      },
      { status: 500 }
    );
  }

  let questions: string[];
  try {
    questions = await generateInterviewQuestions({
      role,
      difficulty,
      questionCount,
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
          "We couldn't generate your interview questions right now. Please try again.",
      },
      { status: 502 }
    );
  }

  const { data: session, error: insertError } = await supabase
    .from("sessions")
    .insert({
      user_id: user.id,
      role,
      difficulty,
      question_count: questionCount,
      status: "in_progress",
      questions,
    })
    .select("id")
    .single();

  if (insertError || !session) {
    return NextResponse.json(
      { error: "Failed to save your interview session. Please try again." },
      { status: 500 }
    );
  }

  return NextResponse.json(
    {
      sessionId: session.id,
      rateLimit: {
        ...rateLimit,
        used: rateLimit.used + 1,
        remaining: Math.max(0, rateLimit.remaining - 1),
      },
    },
    { status: 201 }
  );
}
