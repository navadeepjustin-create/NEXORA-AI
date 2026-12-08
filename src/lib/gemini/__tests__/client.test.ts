import { describe, expect, it, vi } from "vitest";
import {
  generateInterviewQuestions,
  scoreInterviewAnswer,
  type GeminiClientLike,
} from "@/lib/gemini/client";

describe("Gemini client with retries (mocked)", () => {
  it("retries up to 2 times on invalid JSON or API errors before succeeding", async () => {
    const createMock = vi
      .fn()
      .mockRejectedValueOnce(new Error("Transient 503"))
      .mockResolvedValueOnce({ output_text: "not valid json" })
      .mockResolvedValueOnce({
        output_text: JSON.stringify({
          score: 9,
          strengths: ["Clear caching strategy"],
          improvements: ["Mention invalidation lag"],
          idealAnswer: "Combine cache-aside with event-driven invalidation.",
        }),
      });

    const mockAi: GeminiClientLike = {
      interactions: { create: createMock },
    };

    const feedback = await scoreInterviewAnswer({
      role: "Backend",
      difficulty: "Medium",
      question: "How do you keep a Redis cache consistent with Postgres?",
      answer: "Use cache-aside reads and publish invalidations via an outbox.",
      aiClient: mockAi,
      model: "gemini-4-hydrogen",
    });

    expect(createMock).toHaveBeenCalledTimes(3);
    expect(createMock).toHaveBeenCalledWith(
      expect.objectContaining({
        model: "gemini-4-hydrogen",
        store: false,
      })
    );
    expect(feedback.score).toBe(9);
  });

  it("throws after exhausting 2 retries (3 total failed attempts)", async () => {
    const createMock = vi
      .fn()
      .mockResolvedValue({ output_text: "{ broken json" });

    const mockAi: GeminiClientLike = {
      interactions: { create: createMock },
    };

    await expect(
      scoreInterviewAnswer({
        role: "Frontend",
        difficulty: "Easy",
        question: "What is event bubbling?",
        answer: "Events propagate up the DOM tree.",
        aiClient: mockAi,
        model: "gemini-4-hydrogen",
      })
    ).rejects.toThrow();

    expect(createMock).toHaveBeenCalledTimes(3);
  });

  it("generates exact question count via mocked interactions API", async () => {
    const createMock = vi.fn().mockResolvedValue({
      output_text: JSON.stringify({
        questions: [
          "Question one about state management.",
          "Question two about hydration.",
          "Question three about accessibility.",
        ],
      }),
    });

    const mockAi: GeminiClientLike = {
      interactions: { create: createMock },
    };

    const questions = await generateInterviewQuestions({
      role: "Frontend",
      difficulty: "Medium",
      questionCount: 3,
      aiClient: mockAi,
      model: "gemini-4-hydrogen",
    });

    expect(questions).toHaveLength(3);
    expect(createMock).toHaveBeenCalledTimes(1);
  });
});
