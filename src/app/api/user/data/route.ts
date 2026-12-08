import { NextResponse } from "next/server";
import { EnvValidationError, getServerEnv } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function DELETE() {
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
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { error: answersError } = await supabase
    .from("answers")
    .delete()
    .eq("user_id", user.id);

  if (answersError) {
    return NextResponse.json(
      { error: "Failed to delete your answers." },
      { status: 500 }
    );
  }

  const { error: sessionsError } = await supabase
    .from("sessions")
    .delete()
    .eq("user_id", user.id);

  if (sessionsError) {
    return NextResponse.json(
      { error: "Failed to delete your interview sessions." },
      { status: 500 }
    );
  }

  return NextResponse.json({ deleted: true });
}
