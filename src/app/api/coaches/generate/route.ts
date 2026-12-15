import { NextResponse, type NextRequest } from "next/server";
import { coachGenerateRequestSchema } from "@/lib/coaches/schemas";
import { EnvValidationError, getServerEnv } from "@/lib/env";
import { GeminiServiceError } from "@/lib/gemini/client";
import { generateCoachArtifact } from "@/lib/gemini/coaches";
import { readBoundedJsonBody } from "@/lib/http/request";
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
      { error: "Please sign in to use AI coaches." },
      { status: 401 }
    );
  }

  const bodyResult = await readBoundedJsonBody(request, 32768);
  if (!bodyResult.ok) {
    return bodyResult.response;
  }

  const parsed = coachGenerateRequestSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid coach request parameters." },
      { status: 400 }
    );
  }

  if (parsed.data.coachSlug === "interview") {
    return NextResponse.json(
      { error: "Interview sessions use /api/interview/start." },
      { status: 400 }
    );
  }

  await ensureProfileAndPreferences(supabase, user.id);

  try {
    const quota = await consumeEndpointQuota(
      supabase,
      user.id,
      "coach_generate"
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
            : "Could not verify coach generation quota.",
      },
      { status: 500 }
    );
  }

  try {
    const data = await generateCoachArtifact({
      coachSlug: parsed.data.coachSlug,
      mode: parsed.data.mode,
      input: parsed.data.input,
    });
    return NextResponse.json({ data });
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
          "NEXORA AI had trouble generating this coaching plan right now. Please try again.",
      },
      { status: 502 }
    );
  }
}
