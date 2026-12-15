import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { EnvValidationError, getServerEnv } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ sessionId: string }> }
) {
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

  const { sessionId } = await context.params;
  if (!z.string().uuid().safeParse(sessionId).success) {
    return NextResponse.json(
      { error: "Invalid session identifier." },
      { status: 400 }
    );
  }
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { error } = await supabase
    .from("sessions")
    .delete()
    .eq("id", sessionId)
    .eq("user_id", user.id);

  if (error) {
    return NextResponse.json(
      { error: "Failed to delete interview session." },
      { status: 500 }
    );
  }

  return NextResponse.json({ deleted: true });
}
