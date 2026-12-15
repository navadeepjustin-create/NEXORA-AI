import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

export type RateLimitedEndpoint =
  | "interview_start"
  | "interview_score"
  | "coach_generate"
  | "coach_chat";

export const ENDPOINT_QUOTA_CONFIG: Record<
  RateLimitedEndpoint,
  { limit: number; windowSeconds: number; friendlyLabel: string }
> = {
  interview_start: {
    limit: 10,
    windowSeconds: 86400,
    friendlyLabel: "10 interview sessions in 24 hours",
  },
  interview_score: {
    limit: 60,
    windowSeconds: 3600,
    friendlyLabel: "60 answer evaluations per hour",
  },
  coach_generate: {
    limit: 40,
    windowSeconds: 3600,
    friendlyLabel: "40 studio generations per hour",
  },
  coach_chat: {
    limit: 120,
    windowSeconds: 3600,
    friendlyLabel: "120 AI coach messages per hour",
  },
};

export interface EndpointQuotaResult {
  allowed: boolean;
  used: number;
  remaining: number;
  limit: number;
  message: string | null;
}

export async function consumeEndpointQuota(
  supabase: SupabaseClient<Database>,
  userId: string,
  endpoint: RateLimitedEndpoint,
  now: Date = new Date()
): Promise<EndpointQuotaResult> {
  const cfg = ENDPOINT_QUOTA_CONFIG[endpoint];

  const { data, error } = await supabase.rpc("consume_usage_quota", {
    p_endpoint: endpoint,
    p_window_seconds: cfg.windowSeconds,
    p_limit: cfg.limit,
  });

  if (!error && Array.isArray(data) && data.length > 0) {
    const row = data[0];
    return {
      allowed: row.allowed,
      used: row.used,
      remaining: row.remaining,
      limit: cfg.limit,
      message: row.allowed
        ? null
        : `You have reached the limit of ${cfg.friendlyLabel}. Please try again shortly.`,
    };
  }

  // Fallback only if RPC is not yet created (42883 / PGRST202)
  const missingRpc =
    error &&
    (error.code === "42883" ||
      error.code === "PGRST202" ||
      /consume_usage_quota|could not find the function/i.test(error.message));

  if (error && !missingRpc) {
    throw new Error(`Rate limit check failed: ${error.message}`);
  }

  const cutoffIso = new Date(
    now.getTime() - cfg.windowSeconds * 1000
  ).toISOString();

  const { count, error: countError } = await supabase
    .from("usage_events")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("endpoint", endpoint)
    .gte("created_at", cutoffIso);

  if (countError) {
    // If usage_events itself isn't migrated yet, let interview_start rely on sessions count
    if (endpoint === "interview_start") {
      return {
        allowed: true,
        used: 0,
        remaining: cfg.limit,
        limit: cfg.limit,
        message: null,
      };
    }
    throw new Error(`Unable to verify API rate limit: ${countError.message}`);
  }

  const currentUsed = count ?? 0;
  if (currentUsed >= cfg.limit) {
    return {
      allowed: false,
      used: currentUsed,
      remaining: 0,
      limit: cfg.limit,
      message: `You have reached the limit of ${cfg.friendlyLabel}. Please try again shortly.`,
    };
  }

  await supabase.from("usage_events").insert({ user_id: userId, endpoint });

  return {
    allowed: true,
    used: currentUsed + 1,
    remaining: Math.max(0, cfg.limit - (currentUsed + 1)),
    limit: cfg.limit,
    message: null,
  };
}
