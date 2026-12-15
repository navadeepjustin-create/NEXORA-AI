import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { coachSlugSchema } from "@/lib/coaches/schemas";
import { EnvValidationError, getServerEnv } from "@/lib/env";
import {
  parsePaginationInt,
  readBoundedJsonBody,
} from "@/lib/http/request";
import { ensureProfileAndPreferences } from "@/lib/supabase/auth-callback";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const createConversationSchema = z.object({
  coachSlug: coachSlugSchema,
  title: z.string().trim().min(1).max(120).optional(),
});

const patchConversationSchema = z.object({
  conversationId: z.string().uuid(),
  title: z.string().trim().min(1).max(120).optional(),
  archived: z.boolean().optional(),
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

  const { searchParams } = new URL(request.url);
  const coachSlug = searchParams.get("coachSlug");
  const limit = parsePaginationInt(searchParams.get("limit"), 20, 1, 50);
  const offset = parsePaginationInt(searchParams.get("offset"), 0, 0, 10000);

  let query = supabase
    .from("coach_conversations")
    .select("id, coach_type, title, created_at, updated_at, archived")
    .eq("user_id", user.id)
    .eq("archived", false)
    .order("updated_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (coachSlug && coachSlugSchema.safeParse(coachSlug).success) {
    query = query.eq("coach_type", coachSlug as z.infer<typeof coachSlugSchema>);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json(
      { error: "Failed to load conversations." },
      { status: 500 }
    );
  }

  return NextResponse.json({ conversations: data ?? [] });
}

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
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const bodyResult = await readBoundedJsonBody(request, 8192);
  if (!bodyResult.ok) return bodyResult.response;

  const parsed = createConversationSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid conversation payload." },
      { status: 400 }
    );
  }

  await ensureProfileAndPreferences(supabase, user.id);

  const { data, error } = await supabase
    .from("coach_conversations")
    .insert({
      user_id: user.id,
      coach_type: parsed.data.coachSlug,
      title: parsed.data.title ?? "New conversation",
    })
    .select("id, coach_type, title, created_at, updated_at, archived")
    .single();

  if (error || !data) {
    return NextResponse.json(
      { error: "Failed to create conversation." },
      { status: 500 }
    );
  }

  return NextResponse.json({ conversation: data }, { status: 201 });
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

  const bodyResult = await readBoundedJsonBody(request, 8192);
  if (!bodyResult.ok) return bodyResult.response;

  const parsed = patchConversationSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid conversation update." },
      { status: 400 }
    );
  }

  const updates: { title?: string; archived?: boolean } = {};
  if (parsed.data.title !== undefined) updates.title = parsed.data.title;
  if (parsed.data.archived !== undefined) updates.archived = parsed.data.archived;

  if (Object.keys(updates).length === 0) {
    return NextResponse.json(
      { error: "Provide at least one field to update." },
      { status: 400 }
    );
  }

  const { data, error } = await supabase
    .from("coach_conversations")
    .update(updates)
    .eq("id", parsed.data.conversationId)
    .eq("user_id", user.id)
    .select("id, coach_type, title, created_at, updated_at, archived")
    .maybeSingle();

  if (error || !data) {
    return NextResponse.json(
      { error: "Conversation not found or update failed." },
      { status: 404 }
    );
  }

  return NextResponse.json({ conversation: data });
}

export async function DELETE(request: NextRequest) {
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

  const id = new URL(request.url).searchParams.get("id");
  if (!id || !z.string().uuid().safeParse(id).success) {
    return NextResponse.json(
      { error: "Valid conversation id is required." },
      { status: 400 }
    );
  }

  const { error } = await supabase
    .from("coach_conversations")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return NextResponse.json(
      { error: "Failed to delete conversation." },
      { status: 500 }
    );
  }

  return NextResponse.json({ deleted: true });
}
