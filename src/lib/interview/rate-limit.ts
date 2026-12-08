import type { SupabaseClient } from "@supabase/supabase-js";
import {
  MAX_SESSIONS_PER_24_HOURS,
  RATE_LIMIT_WINDOW_HOURS,
} from "@/lib/interview/constants";
import type { Database } from "@/types/database";

export interface RateLimitStatus {
  allowed: boolean;
  used: number;
  remaining: number;
  limit: number;
  windowHours: number;
  message: string | null;
}

export function evaluateDailySessionLimit(
  recentSessionCount: number,
  limit = MAX_SESSIONS_PER_24_HOURS
): RateLimitStatus {
  const safeUsed = Math.max(0, Math.floor(recentSessionCount));
  const remaining = Math.max(0, limit - safeUsed);
  const allowed = safeUsed < limit;

  return {
    allowed,
    used: safeUsed,
    remaining,
    limit,
    windowHours: RATE_LIMIT_WINDOW_HOURS,
    message: allowed
      ? null
      : `You have reached the limit of ${limit} interview sessions in ${RATE_LIMIT_WINDOW_HOURS} hours. Review your past results on the dashboard and try again later.`,
  };
}

export async function checkUserDailySessionLimit(
  supabase: SupabaseClient<Database>,
  userId: string,
  now: Date = new Date()
): Promise<RateLimitStatus> {
  const cutoffIso = new Date(
    now.getTime() - RATE_LIMIT_WINDOW_HOURS * 60 * 60 * 1000
  ).toISOString();

  const { count, error } = await supabase
    .from("sessions")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .gte("created_at", cutoffIso);

  if (error) {
    throw new Error(`Unable to verify daily session limit: ${error.message}`);
  }

  return evaluateDailySessionLimit(count ?? 0);
}
