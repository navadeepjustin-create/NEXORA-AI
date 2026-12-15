import type { EmailOtpType, SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

const ALLOWED_OTP_TYPES = new Set<EmailOtpType>([
  "signup",
  "invite",
  "magiclink",
  "recovery",
  "email_change",
  "email",
]);

export function sanitizeNextPath(rawNext: string | null): string {
  if (!rawNext || !rawNext.startsWith("/") || rawNext.startsWith("//")) {
    return "/dashboard";
  }
  return rawNext;
}

export function isAllowedOtpType(raw: string | null): raw is EmailOtpType {
  return raw !== null && ALLOWED_OTP_TYPES.has(raw as EmailOtpType);
}

export async function processAuthCallbackParams(params: {
  supabase: SupabaseClient<Database>;
  code: string | null;
  tokenHash: string | null;
  type: string | null;
  next: string | null;
}): Promise<
  | { ok: true; redirectPath: string; userId: string | null }
  | { ok: false; errorCode: string }
> {
  const redirectPath = sanitizeNextPath(params.next);

  if (params.code) {
    const { data, error } = await params.supabase.auth.exchangeCodeForSession(
      params.code
    );
    if (error) {
      return { ok: false, errorCode: error.message };
    }

    const userId = data.user?.id ?? null;
    if (userId) {
      await ensureProfileAndPreferences(params.supabase, userId);
    }
    return { ok: true, redirectPath, userId };
  }

  if (params.tokenHash && isAllowedOtpType(params.type)) {
    const { data, error } = await params.supabase.auth.verifyOtp({
      token_hash: params.tokenHash,
      type: params.type,
    });
    if (error) {
      return { ok: false, errorCode: error.message };
    }

    const userId = data.user?.id ?? null;
    if (userId) {
      await ensureProfileAndPreferences(params.supabase, userId);
    }
    const target =
      params.type === "recovery" && redirectPath === "/dashboard"
        ? "/settings"
        : redirectPath;
    return { ok: true, redirectPath: target, userId };
  }

  return { ok: false, errorCode: "missing_auth_code" };
}

export async function ensureProfileAndPreferences(
  supabase: SupabaseClient<Database>,
  userId: string,
  displayName?: string | null
) {
  await supabase
    .from("profiles")
    .upsert(
      displayName ? { id: userId, display_name: displayName } : { id: userId },
      { onConflict: "id", ignoreDuplicates: !displayName }
    );

  await supabase
    .from("user_preferences")
    .upsert(
      { user_id: userId },
      { onConflict: "user_id", ignoreDuplicates: true }
    );
}
