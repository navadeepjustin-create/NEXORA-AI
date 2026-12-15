import { describe, expect, it, vi } from "vitest";
import {
  COACH_CATALOG,
  filterCoaches,
  getCoachBySlug,
} from "@/lib/coaches/catalog";
import {
  coachChatRequestSchema,
  coachGenerateRequestSchema,
} from "@/lib/coaches/schemas";
import { generateCoachArtifact, runCoachChatTurn } from "@/lib/gemini/coaches";
import type { GeminiClientLike } from "@/lib/gemini/client";

describe("NEXORA 10-coach catalog and schemas", () => {
  it("contains all 10 distinct AI coaches with valid routes and prompts", () => {
    expect(COACH_CATALOG).toHaveLength(10);
    const names = COACH_CATALOG.map((c) => c.name);
    expect(names).toEqual(
      expect.arrayContaining([
        "Interview Coach",
        "Chef Coach",
        "Sports Coach",
        "Study Coach",
        "Fitness Coach",
        "Coding Coach",
        "Language Coach",
        "Finance Coach",
        "Music Coach",
        "Creativity Coach",
      ])
    );

    for (const coach of COACH_CATALOG) {
      expect(getCoachBySlug(coach.slug)).toBeDefined();
      expect(coach.href).toBe(`/coaches/${coach.slug}`);
      expect(coach.suggestedPrompts.length).toBeGreaterThanOrEqual(2);
    }
  });

  it("filters coaches accurately by category and search query", () => {
    const career = filterCoaches(COACH_CATALOG, { category: "Career & Tech" });
    expect(career.map((c) => c.slug)).toEqual(["interview", "coding"]);

    const chefOnly = filterCoaches(COACH_CATALOG, { query: "culinary" });
    expect(chefOnly.map((c) => c.slug)).toEqual(["chef"]);

    const empty = filterCoaches(COACH_CATALOG, {
      category: "Finance & Strategy",
      query: "guitar",
    });
    expect(empty).toHaveLength(0);
  });

  it("validates coach chat and generate Zod schemas", () => {
    expect(
      coachChatRequestSchema.safeParse({
        coachSlug: "coding",
        messages: [{ role: "user", content: "Explain closures" }],
      }).success
    ).toBe(true);

    expect(
      coachChatRequestSchema.safeParse({
        coachSlug: "unknown",
        messages: [{ role: "user", content: "Hi" }],
      }).success
    ).toBe(false);

    expect(
      coachGenerateRequestSchema.safeParse({
        coachSlug: "chef",
        mode: "recipes",
        input: { ingredients: "eggs, spinach" },
      }).success
    ).toBe(true);
  });

  it("generates structured coach outputs and chat replies via mocked Gemini", async () => {
    const createMock = vi
      .fn()
      .mockResolvedValueOnce({
        output_text: JSON.stringify({
          recipes: [
            {
              title: "Garlic Spinach Skillet",
              cookTime: "15 mins",
              difficulty: "Easy",
              summary: "Quick high-protein skillet.",
              ingredients: ["3 eggs", "2 cups spinach", "2 cloves garlic"],
              steps: ["Sauté garlic", "Wilt spinach", "Fold in eggs"],
              chefTip: "Finish with lemon zest.",
            },
          ],
        }),
      })
      .mockResolvedValueOnce({
        output_text: "Use plain Greek yogurt at a 1:1 ratio.",
      });

    const mockAi: GeminiClientLike = {
      interactions: { create: createMock },
    };

    const recipes = await generateCoachArtifact({
      coachSlug: "chef",
      mode: "recipes",
      input: { ingredients: "eggs, spinach, garlic" },
      aiClient: mockAi,
      model: "gemini-4-hydrogen",
    });

    expect(recipes).toMatchObject({
      recipes: [{ title: "Garlic Spinach Skillet" }],
    });

    const reply = await runCoachChatTurn({
      coachSlug: "chef",
      messages: [{ role: "user", content: "Swap for cream?" }],
      aiClient: mockAi,
      model: "gemini-4-hydrogen",
    });

    expect(reply).toContain("Greek yogurt");
    expect(createMock).toHaveBeenCalledTimes(2);
  });
});
