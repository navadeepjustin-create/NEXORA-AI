import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { coachSlugSchema } from "@/lib/coaches/schemas";
import { EnvValidationError, getServerEnv } from "@/lib/env";
import { GeminiServiceError } from "@/lib/gemini/client";
import { runCoachChatTurn } from "@/lib/gemini/coaches";
import { readBoundedJsonBody } from "@/lib/http/request";
import { consumeEndpointQuota } from "@/lib/rate-limit";
import { ensureProfileAndPreferences } from "@/lib/supabase/auth-callback";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const maxDuration = 60;

const persistentChatBodySchema = z.object({
  coachSlug: coachSlugSchema,
  conversationId: z.string().uuid().optional(),
  message: z.string().trim().min(1).max(6000),
  clientMessageId: z.string().trim().min(1).max(120).optional(),
  context: z.string().trim().max(2000).optional(),
});

const legacyChatBodySchema = z.object({
  coachSlug: coachSlugSchema,
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().trim().min(1).max(6000),
      })
    )
    .min(1)
    .max(30),
  context: z.string().trim().max(2000).optional(),
});

function buildConversationTitle(message: string): string {
  const clean = message.replace(/\s+/g, " ").trim();
  return clean.length > 54 ? `${clean.slice(0, 51)}...` : clean;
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
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json(
      { error: "Please sign in to chat with NEXORA coaches." },
      { status: 401 }
    );
  }

  const bodyResult = await readBoundedJsonBody(request, 32768);
  if (!bodyResult.ok) {
    return bodyResult.response;
  }

  const persistentParsed = persistentChatBodySchema.safeParse(bodyResult.data);
  const legacyParsed = !persistentParsed.success
    ? legacyChatBodySchema.safeParse(bodyResult.data)
    : null;

  if (!persistentParsed.success && (!legacyParsed || !legacyParsed.success)) {
    return NextResponse.json(
      { error: "Please enter a valid message." },
      { status: 400 }
    );
  }

  await ensureProfileAndPreferences(supabase, user.id);

  if (persistentParsed.success) {
    const { coachSlug, message, clientMessageId, context } =
      persistentParsed.data;
    let conversationId = persistentParsed.data.conversationId;
    let conversationTitle = buildConversationTitle(message);
    let existingUserMsg: {
      id: string;
      conversation_id: string;
      user_id: string;
      role: string;
      content: string;
      metadata: unknown;
      created_at: string;
    } | null = null;

    if (conversationId) {
      const { data: existingConv, error: convError } = await supabase
        .from("coach_conversations")
        .select("id, title, coach_type")
        .eq("id", conversationId)
        .eq("user_id", user.id)
        .eq("coach_type", coachSlug)
        .maybeSingle();

      if (convError || !existingConv) {
        return NextResponse.json(
          { error: "Conversation not found." },
          { status: 404 }
        );
      }
      conversationTitle = existingConv.title;

      // Deduplicate retries / double-clicks with same clientMessageId
      if (clientMessageId) {
        const { data: recentMsgs } = await supabase
          .from("coach_messages")
          .select("id, conversation_id, user_id, role, content, metadata, created_at")
          .eq("conversation_id", conversationId)
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(6);

        existingUserMsg =
          recentMsgs?.find(
            (m) =>
              m.role === "user" &&
              (m.metadata as Record<string, unknown> | null)?.clientMessageId ===
                clientMessageId
          ) ?? null;
        const existingAssistantMsg = recentMsgs?.find(
          (m) =>
            m.role === "assistant" &&
            (m.metadata as Record<string, unknown> | null)?.replyToClientId ===
              clientMessageId
        );

        if (existingUserMsg && existingAssistantMsg) {
          return NextResponse.json({
            conversationId,
            title: conversationTitle,
            reply: existingAssistantMsg.content,
            userMessage: existingUserMsg,
            assistantMessage: existingAssistantMsg,
            deduplicated: true,
          });
        }
      }
    }

    try {
      const quota = await consumeEndpointQuota(supabase, user.id, "coach_chat");
      if (!quota.allowed) {
        return NextResponse.json({ error: quota.message }, { status: 429 });
      }
    } catch (error) {
      return NextResponse.json(
        {
          error:
            error instanceof Error
              ? error.message
              : "Could not verify chat quota.",
        },
        { status: 500 }
      );
    }

    const historyMessages = conversationId
      ? (
          (
            await supabase
              .from("coach_messages")
              .select("role, content")
              .eq("conversation_id", conversationId)
              .eq("user_id", user.id)
              .order("created_at", { ascending: true })
              .limit(30)
          ).data ?? []
        ).map((row) => ({
          role: row.role as "user" | "assistant",
          content: row.content,
        }))
      : [];

    const messagesForModel = existingUserMsg
      ? historyMessages
      : [...historyMessages, { role: "user" as const, content: message }];

    let reply: string;
    try {
      reply = await runCoachChatTurn({
        coachSlug,
        messages: messagesForModel,
        context,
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
            "Your coach could not respond right now. Your message is preserved—please try again.",
        },
        { status: 502 }
      );
    }

    if (!conversationId) {
      const { data: createdConv, error: createError } = await supabase
        .from("coach_conversations")
        .insert({
          user_id: user.id,
          coach_type: coachSlug,
          title: conversationTitle,
        })
        .select("id, title")
        .single();

      if (createError || !createdConv) {
        return NextResponse.json(
          { error: "Could not start coach conversation." },
          { status: 500 }
        );
      }
      conversationId = createdConv.id;
      conversationTitle = createdConv.title;
    }

    const insertedUser = existingUserMsg
      ? existingUserMsg
      : (
          await supabase
            .from("coach_messages")
            .insert({
              conversation_id: conversationId,
              user_id: user.id,
              role: "user",
              content: message,
              metadata: clientMessageId ? { clientMessageId } : {},
            })
            .select(
              "id, conversation_id, user_id, role, content, metadata, created_at"
            )
            .single()
        ).data;

    const { data: insertedAssistant, error: assistantInsertError } =
      await supabase
        .from("coach_messages")
        .insert({
          conversation_id: conversationId,
          user_id: user.id,
          role: "assistant",
          content: reply,
          metadata: clientMessageId ? { replyToClientId: clientMessageId } : {},
        })
        .select(
          "id, conversation_id, user_id, role, content, metadata, created_at"
        )
        .single();

    if (assistantInsertError) {
      return NextResponse.json(
        { error: "Failed to save coach reply. Please try again." },
        { status: 500 }
      );
    }

    await supabase
      .from("coach_conversations")
      .update({ updated_at: new Date().toISOString() })
      .eq("id", conversationId)
      .eq("user_id", user.id);

    return NextResponse.json({
      conversationId,
      title: conversationTitle,
      reply,
      userMessage: insertedUser,
      assistantMessage: insertedAssistant,
    });
  }

  // Legacy stateless fallback
  if (!legacyParsed || !legacyParsed.success) {
    return NextResponse.json(
      { error: "Please enter a valid message." },
      { status: 400 }
    );
  }
  const legacyData = legacyParsed.data;
  try {
    const quota = await consumeEndpointQuota(supabase, user.id, "coach_chat");
    if (!quota.allowed) {
      return NextResponse.json({ error: quota.message }, { status: 429 });
    }
    const reply = await runCoachChatTurn(legacyData);
    return NextResponse.json({ reply });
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
          "Your coach could not respond right now. Your message is preserved—please try again.",
      },
      { status: 502 }
    );
  }
}
