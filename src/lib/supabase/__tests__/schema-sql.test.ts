import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = process.cwd();

describe("Supabase schema.sql and migrations verification", () => {
  const schemaSql = fs.readFileSync(
    path.join(ROOT, "supabase/schema.sql"),
    "utf8"
  );
  const initialMigration = fs.readFileSync(
    path.join(ROOT, "supabase/migrations/202612090001_initial_schema.sql"),
    "utf8"
  );
  const ecosystemMigration = fs.readFileSync(
    path.join(ROOT, "supabase/migrations/202612090002_nexora_ecosystem.sql"),
    "utf8"
  );

  const requiredTables = [
    "profiles",
    "sessions",
    "answers",
    "coach_conversations",
    "coach_messages",
    "coach_progress",
    "user_preferences",
    "usage_events",
    "saved_items",
  ];

  it("defines all 9 idempotent tables with RLS enabled in schema.sql", () => {
    for (const table of requiredTables) {
      expect(schemaSql).toMatch(
        new RegExp(`create table if not exists public\\.${table}\\b`, "i")
      );
      expect(schemaSql).toMatch(
        new RegExp(`alter table public\\.${table} enable row level security`, "i")
      );
    }
  });

  it("uses drop policy if exists before every create policy", () => {
    const createCount = (schemaSql.match(/create policy /gi) ?? []).length;
    const dropCount = (schemaSql.match(/drop policy if exists /gi) ?? []).length;
    expect(createCount).toBeGreaterThanOrEqual(20);
    expect(dropCount).toBe(createCount);
  });

  it("includes updated_at triggers, signup trigger, and atomic consume_usage_quota RPC", () => {
    expect(schemaSql).toContain("function public.set_updated_at()");
    expect(schemaSql).toContain("function public.handle_new_user()");
    expect(schemaSql).toContain("function public.consume_usage_quota(");
    expect(schemaSql).toContain("pg_advisory_xact_lock");

    expect(initialMigration).toContain("public.sessions");
    expect(ecosystemMigration).toContain("public.coach_conversations");
    expect(ecosystemMigration).toContain("public.consume_usage_quota");
  });
});
