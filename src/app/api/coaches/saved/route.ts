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

const createSavedItemSchema = z.object({
  coachSlug: coachSlugSchema,
  itemType: z.string().trim().min(1).max(64),
  title: z.string().trim().min(1).max(160),
  content: z.record(z.string(), z.unknown()),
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
    .from("saved_items")
    .select("id, coach_type, item_type, title, content, created_at, updated_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (coachSlug && coachSlugSchema.safeParse(coachSlug).success) {
    query = query.eq("coach_type", coachSlug as z.infer<typeof coachSlugSchema>);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json(
      { error: "Failed to load saved items." },
      { status: 500 }
    );
  }

  return NextResponse.json({ items: data ?? [] });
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

  const bodyResult = await readBoundedJsonBody(request, 65536);
  if (!bodyResult.ok) return bodyResult.response;

  const parsed = createSavedItemSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid saved item payload." },
      { status: 400 }
    );
  }

  await ensureProfileAndPreferences(supabase, user.id);

  const { data, error } = await supabase
    .from("saved_items")
    .insert({
      user_id: user.id,
      coach_type: parsed.data.coachSlug,
      item_type: parsed.data.itemType,
      title: parsed.data.title,
      content: parsed.data.content,
    })
    .select("id, coach_type, item_type, title, content, created_at, updated_at")
    .single();

  if (error || !data) {
    return NextResponse.json(
      { error: "Failed to save item." },
      { status: 500 }
    );
  }

  return NextResponse.json({ item: data }, { status: 201 });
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
      { error: "Valid saved item id is required." },
      { status: 400 }
    );
  }

  const { error } = await supabase
    .from("saved_items")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return NextResponse.json(
      { error: "Failed to delete saved item." },
      { status: 500 }
    );
  }

  return NextResponse.json({ deleted: true });
}
