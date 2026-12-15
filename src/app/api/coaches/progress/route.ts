import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { coachSlugSchema } from "@/lib/coaches/schemas";
import { EnvValidationError, getServerEnv } from "@/lib/env";
import { readBoundedJsonBody } from "@/lib/http/request";
import { ensureProfileAndPreferences } from "@/lib/supabase/auth-callback";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const upsertProgressSchema = z.object({
  coachSlug: coachSlugSchema,
  progressType: z.string().trim().min(1).max(64),
  progressData: z.record(z.string(), z.unknown()),
});

export async function GET(request: NextRequest) {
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
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const coachSlug = new URL(request.url).searchParams.get("coachSlug");
  let query = supabase
    .from("coach_progress")
    .select("id, coach_type, progress_type, progress_data, updated_at")
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false });

  if (coachSlug && coachSlugSchema.safeParse(coachSlug).success) {
    query = query.eq("coach_type", coachSlug as z.infer<typeof coachSlugSchema>);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json(
      { error: "Failed to load coach progress." },
      { status: 500 }
    );
  }

  return NextResponse.json({ progress: data ?? [] });
}

export async function PUT(request: NextRequest) {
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
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const bodyResult = await readBoundedJsonBody(request, 32768);
  if (!bodyResult.ok) return bodyResult.response;

  const parsed = upsertProgressSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid progress payload." },
      { status: 400 }
    );
  }

  await ensureProfileAndPreferences(supabase, user.id);

  const { data, error } = await supabase
    .from("coach_progress")
    .upsert(
      {
        user_id: user.id,
        coach_type: parsed.data.coachSlug,
        progress_type: parsed.data.progressType,
        progress_data: parsed.data.progressData,
      },
      { onConflict: "user_id,coach_type,progress_type" }
    )
    .select("id, coach_type, progress_type, progress_data, updated_at")
    .single();

  if (error || !data) {
    return NextResponse.json(
      { error: "Failed to save coach progress." },
      { status: 500 }
    );
  }

  return NextResponse.json({ progress: data });
}
