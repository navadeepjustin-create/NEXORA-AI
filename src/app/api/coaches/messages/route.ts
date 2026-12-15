import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { EnvValidationError, getServerEnv } from "@/lib/env";
import { parsePaginationInt } from "@/lib/http/request";
import { createSupabaseServerClient } from "@/lib/supabase/server";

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

  const { searchParams } = new URL(request.url);
  const conversationId = searchParams.get("conversationId");
  const limit = parsePaginationInt(searchParams.get("limit"), 40, 1, 100);
  const before = searchParams.get("before");

  if (!conversationId || !z.string().uuid().safeParse(conversationId).success) {
    return NextResponse.json(
      { error: "Valid conversationId is required." },
      { status: 400 }
    );
  }

  if (before && Number.isNaN(Date.parse(before))) {
    return NextResponse.json(
      { error: "Invalid pagination cursor." },
      { status: 400 }
    );
  }

  // Ownership check on parent conversation
  const { data: conv } = await supabase
    .from("coach_conversations")
    .select("id")
    .eq("id", conversationId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!conv) {
    return NextResponse.json(
      { error: "Conversation not found." },
      { status: 404 }
    );
  }

  let query = supabase
    .from("coach_messages")
    .select("id, conversation_id, user_id, role, content, metadata, created_at")
    .eq("conversation_id", conversationId)
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(limit + 1);

  if (before) {
    query = query.lt("created_at", before);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json(
      { error: "Failed to load conversation messages." },
      { status: 500 }
    );
  }

  const rows = data ?? [];
  const hasMore = rows.length > limit;
  const page = (hasMore ? rows.slice(0, limit) : rows).slice().reverse();

  return NextResponse.json({ messages: page, hasMore });
}
