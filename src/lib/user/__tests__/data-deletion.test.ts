import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
import { deleteAllUserOwnedData } from "@/lib/user/data-deletion";
import type { Database } from "@/types/database";

describe("deleteAllUserOwnedData", () => {
  it("deletes all 7 user-owned tables in child-to-parent order while preserving profiles", async () => {
    const deletedTables: string[] = [];

    const fromMock = vi.fn((table: string) => ({
      delete: () => ({
        eq: vi.fn(async (col: string, val: string) => {
          expect(col).toBe("user_id");
          expect(val).toBe("user-42");
          deletedTables.push(table);
          return { error: null };
        }),
      }),
    }));

    const supabase = {
      from: fromMock,
    } as unknown as SupabaseClient<Database>;

    await deleteAllUserOwnedData(supabase, "user-42");

    expect(deletedTables).toEqual([
      "answers",
      "sessions",
      "coach_messages",
      "coach_conversations",
      "coach_progress",
      "saved_items",
      "usage_events",
    ]);
    expect(deletedTables).not.toContain("profiles");
  });

  it("throws when any table deletion returns a database error", async () => {
    const fromMock = vi.fn((table: string) => ({
      delete: () => ({
        eq: vi.fn(async () => ({
          error:
            table === "coach_messages"
              ? { message: "RLS constraint failed" }
              : null,
        })),
      }),
    }));

    const supabase = {
      from: fromMock,
    } as unknown as SupabaseClient<Database>;

    await expect(
      deleteAllUserOwnedData(supabase, "user-42")
    ).rejects.toThrow("Failed to delete coach_messages: RLS constraint failed");
  });
});
