import { describe, expect, it, vi } from "vitest";
import {
  extractInteractionText,
  generateInterviewQuestions,
  GeminiServiceError,
  scoreInterviewAnswer,
  testGeminiConnection,
  validateGeminiModel,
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
      }),
      expect.objectContaining({
        maxRetries: 0,
        timeout_ms: 35000,
        retries: { strategy: "none" },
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

  it("validates Gemini model names and rejects deprecated models", () => {
    expect(validateGeminiModel("gemini-4-hydrogen")).toBe("gemini-4-hydrogen");
    expect(() => validateGeminiModel("")).toThrow();
    expect(() => validateGeminiModel("gemini-2.0-flash")).toThrow(/deprecated/i);
  });

  it("tests Gemini connection cleanly with mocked SDK", async () => {
    const mockAi: GeminiClientLike = {
      interactions: {
        create: vi.fn().mockResolvedValue({ output_text: "OK" }),
      },
    };

    const result = await testGeminiConnection({
      aiClient: mockAi,
      model: "gemini-4-hydrogen",
    });

    expect(result).toEqual({ ok: true, model: "gemini-4-hydrogen" });
  });

  it("extracts text from model_output steps when output_text is empty", () => {
    const text = extractInteractionText({
      output_text: "",
      steps: [
        { type: "thought", content: [{ type: "text", text: "ignored" }] },
        {
          type: "model_output",
          content: [
            { type: "text", text: '{"questions":["Q1","Q2","Q3"]}' },
          ],
        },
      ],
    });
    expect(text).toBe('{"questions":["Q1","Q2","Q3"]}');
  });

  it("fails over cleanly to fallbackModel when primary returns 429 rate limit", async () => {
    const createMock = vi
      .fn()
      .mockRejectedValueOnce(Object.assign(new Error("429 quota exceeded"), { status: 429 }))
      .mockResolvedValueOnce({
        output_text: JSON.stringify({
          questions: [
            "Question one on React state?",
            "Question two on bundle splitting?",
            "Question three on ARIA focus traps?",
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
      fallbackModel: "gemini-3.5-flash",
    });

    // Primary breaks immediately on 429 (1 call), fallback succeeds on 1 call
    expect(createMock).toHaveBeenCalledTimes(2);
    expect(createMock.mock.calls[0]?.[0]).toMatchObject({
      model: "gemini-4-hydrogen",
    });
    expect(createMock.mock.calls[1]?.[0]).toMatchObject({
      model: "gemini-3.5-flash",
    });
    expect(questions).toHaveLength(3);
  });

  it("surfaces GeminiServiceError 429 when primary and fallback both hit 429", async () => {
    const err429 = Object.assign(new Error("Rate limit exceeded 429"), { status: 429 });
    const createMock = vi.fn().mockRejectedValue(err429);
    const mockAi: GeminiClientLike = {
      interactions: { create: createMock },
    };

    await expect(
      generateInterviewQuestions({
        role: "Backend",
        difficulty: "Hard",
        questionCount: 3,
        aiClient: mockAi,
        model: "gemini-4-hydrogen",
        fallbackModel: "gemini-3.5-flash",
      })
    ).rejects.toBeInstanceOf(GeminiServiceError);
  });
});
