import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { EnvValidationError, getServerEnv } from "@/lib/env";
import { readBoundedJsonBody } from "@/lib/http/request";
import { ensureProfileAndPreferences } from "@/lib/supabase/auth-callback";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const updatePreferencesSchema = z.object({
  displayName: z.string().trim().min(1).max(80).optional(),
  theme: z.enum(["system", "dark", "light"]).optional(),
  language: z.string().trim().min(2).max(16).optional(),
  preferences: z.record(z.string(), z.unknown()).optional(),
});

export async function GET() {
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

  await ensureProfileAndPreferences(supabase, user.id);

  const [{ data: profile }, { data: prefs }] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, display_name, avatar_url, created_at, updated_at")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("user_preferences")
      .select("theme, language, preferences, updated_at")
      .eq("user_id", user.id)
      .maybeSingle(),
  ]);

  return NextResponse.json({
    profile: profile ?? null,
    preferences: prefs ?? { theme: "system", language: "en", preferences: {} },
  });
}

export async function PATCH(request: NextRequest) {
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

  const bodyResult = await readBoundedJsonBody(request, 16384);
  if (!bodyResult.ok) return bodyResult.response;

  const parsed = updatePreferencesSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid profile or preferences update." },
      { status: 400 }
    );
  }

  await ensureProfileAndPreferences(supabase, user.id);

  if (parsed.data.displayName !== undefined) {
    const { error: profileErr } = await supabase
      .from("profiles")
      .update({ display_name: parsed.data.displayName })
      .eq("id", user.id);

    if (profileErr) {
      return NextResponse.json(
        { error: "Failed to update display name." },
        { status: 500 }
      );
    }
  }

  const prefUpdate: {
    theme?: "system" | "dark" | "light";
    language?: string;
    preferences?: Record<string, unknown>;
  } = {};

  if (parsed.data.theme !== undefined) prefUpdate.theme = parsed.data.theme;
  if (parsed.data.language !== undefined)
    prefUpdate.language = parsed.data.language;
  if (parsed.data.preferences !== undefined)
    prefUpdate.preferences = parsed.data.preferences;

  if (Object.keys(prefUpdate).length > 0) {
    const { error: prefErr } = await supabase
      .from("user_preferences")
      .update(prefUpdate)
      .eq("user_id", user.id);

    if (prefErr) {
      return NextResponse.json(
        { error: "Failed to update preferences." },
        { status: 500 }
      );
    }
  }

  return NextResponse.json({ updated: true });
}
