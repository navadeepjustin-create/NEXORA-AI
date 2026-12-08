import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
import {
  checkUserDailySessionLimit,
  evaluateDailySessionLimit,
} from "@/lib/interview/rate-limit";
import type { Database } from "@/types/database";

describe("Daily session rate-limit logic", () => {
  it("allows sessions below the 10-per-24h threshold and blocks at 10+", () => {
    expect(evaluateDailySessionLimit(0)).toMatchObject({
      allowed: true,
      used: 0,
      remaining: 10,
      message: null,
    });

    expect(evaluateDailySessionLimit(9)).toMatchObject({
      allowed: true,
      used: 9,
      remaining: 1,
      message: null,
    });

    const blockedAtLimit = evaluateDailySessionLimit(10);
    expect(blockedAtLimit.allowed).toBe(false);
    expect(blockedAtLimit.used).toBe(10);
    expect(blockedAtLimit.remaining).toBe(0);
    expect(blockedAtLimit.message).toContain("10 interview sessions");

    const blockedAboveLimit = evaluateDailySessionLimit(13);
    expect(blockedAboveLimit.allowed).toBe(false);
    expect(blockedAboveLimit.remaining).toBe(0);
  });

  it("queries Supabase for user sessions within the past 24 hours", async () => {
    const gteMock = vi.fn().mockResolvedValue({ count: 10, error: null });
    const eqMock = vi.fn().mockReturnValue({ gte: gteMock });
    const selectMock = vi.fn().mockReturnValue({ eq: eqMock });
    const fromMock = vi.fn().mockReturnValue({ select: selectMock });

    const mockSupabase = {
      from: fromMock,
    } as unknown as SupabaseClient<Database>;

    const now = new Date("2026-12-08T12:00:00.000Z");
    const status = await checkUserDailySessionLimit(
      mockSupabase,
      "user-123",
      now
    );

    expect(fromMock).toHaveBeenCalledWith("sessions");
    expect(selectMock).toHaveBeenCalledWith("id", {
      count: "exact",
      head: true,
    });
    expect(eqMock).toHaveBeenCalledWith("user_id", "user-123");
    expect(gteMock).toHaveBeenCalledWith(
      "created_at",
      "2026-12-07T12:00:00.000Z"
    );
    expect(status.allowed).toBe(false);
    expect(status.used).toBe(10);
  });

  it("fails closed when the database count query returns an error", async () => {
    const gteMock = vi
      .fn()
      .mockResolvedValue({ count: null, error: { message: "DB unavailable" } });
    const eqMock = vi.fn().mockReturnValue({ gte: gteMock });
    const selectMock = vi.fn().mockReturnValue({ eq: eqMock });
    const mockSupabase = {
      from: vi.fn().mockReturnValue({ select: selectMock }),
    } as unknown as SupabaseClient<Database>;

    await expect(
      checkUserDailySessionLimit(mockSupabase, "user-123")
    ).rejects.toThrow("DB unavailable");
  });
});
