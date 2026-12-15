import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
import {
  consumeEndpointQuota,
  ENDPOINT_QUOTA_CONFIG,
} from "@/lib/rate-limit";
import type { Database } from "@/types/database";

describe("Serverless endpoint rate limiting (consumeEndpointQuota)", () => {
  it("uses atomic consume_usage_quota RPC when available", async () => {
    const rpcMock = vi.fn().mockResolvedValue({
      data: [{ allowed: true, used: 3, remaining: 37 }],
      error: null,
    });

    const supabase = {
      rpc: rpcMock,
    } as unknown as SupabaseClient<Database>;

    const result = await consumeEndpointQuota(
      supabase,
      "user-1",
      "coach_generate"
    );

    expect(rpcMock).toHaveBeenCalledWith("consume_usage_quota", {
      p_endpoint: "coach_generate",
      p_window_seconds: ENDPOINT_QUOTA_CONFIG.coach_generate.windowSeconds,
      p_limit: ENDPOINT_QUOTA_CONFIG.coach_generate.limit,
    });
    expect(result).toEqual({
      allowed: true,
      used: 3,
      remaining: 37,
      limit: 40,
      message: null,
    });
  });

  it("returns friendly limit-reached message when quota RPC denies request", async () => {
    const rpcMock = vi.fn().mockResolvedValue({
      data: [{ allowed: false, used: 10, remaining: 0 }],
      error: null,
    });

    const supabase = {
      rpc: rpcMock,
    } as unknown as SupabaseClient<Database>;

    const result = await consumeEndpointQuota(
      supabase,
      "user-1",
      "interview_start"
    );

    expect(result.allowed).toBe(false);
    expect(result.remaining).toBe(0);
    expect(result.message).toContain("10 interview sessions");
  });

  it("falls back to usage_events count + insert when RPC is not yet deployed", async () => {
    const rpcMock = vi.fn().mockResolvedValue({
      data: null,
      error: {
        code: "PGRST202",
        message: "Could not find the function public.consume_usage_quota",
      },
    });

    const insertMock = vi.fn().mockResolvedValue({ error: null });
    const gteMock = vi.fn().mockResolvedValue({ count: 4, error: null });
    const eq2Mock = vi.fn().mockReturnValue({ gte: gteMock });
    const eq1Mock = vi.fn().mockReturnValue({ eq: eq2Mock });
    const selectMock = vi.fn().mockReturnValue({ eq: eq1Mock });

    const fromMock = vi.fn().mockReturnValue({
      select: selectMock,
      insert: insertMock,
    });

    const supabase = {
      rpc: rpcMock,
      from: fromMock,
    } as unknown as SupabaseClient<Database>;

    const result = await consumeEndpointQuota(
      supabase,
      "user-1",
      "coach_chat"
    );

    expect(result.allowed).toBe(true);
    expect(result.used).toBe(5);
    expect(insertMock).toHaveBeenCalledWith({
      user_id: "user-1",
      endpoint: "coach_chat",
    });
  });
});
