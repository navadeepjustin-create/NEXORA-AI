import { describe, expect, it } from "vitest";
import { validateServerEnv } from "@/lib/env";
import {
  answerFeedbackSchema,
  clampScore,
  scoreAnswerRequestSchema,
  startInterviewSchema,
} from "@/lib/interview/schemas";

describe("Interview Zod schemas", () => {
  it("validates valid startInterviewSchema inputs", () => {
    const parsed = startInterviewSchema.parse({
      role: "Frontend",
      difficulty: "Medium",
      questionCount: 5,
    });
    expect(parsed).toEqual({
      role: "Frontend",
      difficulty: "Medium",
      questionCount: 5,
    });
  });

  it("rejects unsupported role, difficulty, or question count", () => {
    expect(
      startInterviewSchema.safeParse({
        role: "Mobile",
        difficulty: "Medium",
        questionCount: 5,
      }).success
    ).toBe(false);

    expect(
      startInterviewSchema.safeParse({
        role: "Backend",
        difficulty: "Impossible",
        questionCount: 5,
      }).success
    ).toBe(false);

    expect(
      startInterviewSchema.safeParse({
        role: "Backend",
        difficulty: "Hard",
        questionCount: 4,
      }).success
    ).toBe(false);
  });

  it("validates scoreAnswerRequestSchema and rejects blank answers", () => {
    const validUuid = "11111111-1111-4111-8111-111111111111";
    expect(
      scoreAnswerRequestSchema.safeParse({
        sessionId: validUuid,
        position: 2,
        answer: "Use a singleflight group to coalesce concurrent cache misses.",
      }).success
    ).toBe(true);

    expect(
      scoreAnswerRequestSchema.safeParse({
        sessionId: "not-a-uuid",
        position: 1,
        answer: "Some answer",
      }).success
    ).toBe(false);

    expect(
      scoreAnswerRequestSchema.safeParse({
        sessionId: validUuid,
        position: 1,
        answer: "   ",
      }).success
    ).toBe(false);
  });

  it("clamps and rounds answerFeedbackSchema scores between 1 and 10", () => {
    expect(clampScore(-2)).toBe(1);
    expect(clampScore(0)).toBe(1);
    expect(clampScore(14)).toBe(10);
    expect(clampScore(7.6)).toBe(8);

    const parsed = answerFeedbackSchema.parse({
      score: 12,
      strengths: ["Clear explanation of indexes"],
      improvements: ["Mention composite index column order"],
      idealAnswer: "Start by analyzing cardinality and query predicates.",
    });
    expect(parsed.score).toBe(10);
  });
});

describe("Environment Zod validation", () => {
  it("lists every missing required variable clearly", () => {
    const result = validateServerEnv({
      NEXT_PUBLIC_SUPABASE_URL: "",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: undefined,
      GEMINI_API_KEY: "test-key",
      GEMINI_MODEL: "",
      NEXT_PUBLIC_SITE_URL: "not-a-url",
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.missing).toEqual(
        expect.arrayContaining([
          "NEXT_PUBLIC_SUPABASE_URL",
          "NEXT_PUBLIC_SUPABASE_ANON_KEY",
          "GEMINI_MODEL",
          "NEXT_PUBLIC_SITE_URL",
        ])
      );
      expect(result.missing).not.toContain("GEMINI_API_KEY");
      expect(result.formattedMessage).toContain("NEXT_PUBLIC_SUPABASE_URL");
      expect(result.formattedMessage).toContain("NEXT_PUBLIC_SITE_URL");
    }
  });

  it("passes when all required env vars are valid", () => {
    const result = validateServerEnv({
      NEXT_PUBLIC_SUPABASE_URL: "https://abc.supabase.co",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon-key",
      GEMINI_API_KEY: "gemini-key",
      GEMINI_MODEL: "gemini-4-hydrogen",
      NEXT_PUBLIC_SITE_URL: "http://localhost:3000",
    });
    expect(result.ok).toBe(true);
  });
});
