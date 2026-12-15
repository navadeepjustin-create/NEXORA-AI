import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
import {
  isAllowedOtpType,
  processAuthCallbackParams,
  sanitizeNextPath,
} from "@/lib/supabase/auth-callback";
import type { Database } from "@/types/database";

function createMockSupabase(overrides?: {
  exchangeResult?: { data: { user: { id: string } | null }; error: { message: string } | null };
  verifyResult?: { data: { user: { id: string } | null }; error: { message: string } | null };
}) {
  const upsertMock = vi.fn().mockResolvedValue({ error: null });
  return {
    upsertMock,
    client: {
      auth: {
        exchangeCodeForSession: vi.fn().mockResolvedValue(
          overrides?.exchangeResult ?? {
            data: { user: { id: "user-pkce-1" } },
            error: null,
          }
        ),
        verifyOtp: vi.fn().mockResolvedValue(
          overrides?.verifyResult ?? {
            data: { user: { id: "user-otp-1" } },
            error: null,
          }
        ),
      },
      from: vi.fn().mockReturnValue({ upsert: upsertMock }),
    } as unknown as SupabaseClient<Database>,
  };
}

describe("Supabase auth callback handling (PKCE + token_hash)", () => {
  it("blocks open-redirect paths in sanitizeNextPath", () => {
    expect(sanitizeNextPath(null)).toBe("/dashboard");
    expect(sanitizeNextPath("https://evil.example")).toBe("/dashboard");
    expect(sanitizeNextPath("//evil.example")).toBe("/dashboard");
    expect(sanitizeNextPath("/coaches/chef")).toBe("/coaches/chef");
  });

  it("validates allowed OTP types cleanly", () => {
    expect(isAllowedOtpType("signup")).toBe(true);
    expect(isAllowedOtpType("recovery")).toBe(true);
    expect(isAllowedOtpType("email")).toBe(true);
    expect(isAllowedOtpType("unknown_type")).toBe(false);
    expect(isAllowedOtpType(null)).toBe(false);
  });

  it("exchanges PKCE auth code and initializes profile & preferences", async () => {
    const { client, upsertMock } = createMockSupabase();
    const res = await processAuthCallbackParams({
      supabase: client,
      code: "pkce-code-123",
      tokenHash: null,
      type: null,
      next: "/coaches/coding",
    });

    expect(res).toEqual({
      ok: true,
      redirectPath: "/coaches/coding",
      userId: "user-pkce-1",
    });
    expect(upsertMock).toHaveBeenCalledTimes(2);
  });

  it("verifies token_hash OTP and sends password recovery links to /settings", async () => {
    const { client } = createMockSupabase();
    const res = await processAuthCallbackParams({
      supabase: client,
      code: null,
      tokenHash: "hash-xyz",
      type: "recovery",
      next: null,
    });

    expect(res).toEqual({
      ok: true,
      redirectPath: "/settings",
      userId: "user-otp-1",
    });
  });

  it("returns error when neither code nor valid token_hash is provided", async () => {
    const { client } = createMockSupabase();
    const res = await processAuthCallbackParams({
      supabase: client,
      code: null,
      tokenHash: null,
      type: null,
      next: "/dashboard",
    });

    expect(res).toEqual({ ok: false, errorCode: "missing_auth_code" });
  });
});
