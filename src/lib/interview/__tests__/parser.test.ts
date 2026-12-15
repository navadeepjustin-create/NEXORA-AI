import { describe, expect, it } from "vitest";
import {
  AiResponseParseError,
  parseGeneratedQuestions,
  parseScoreFeedback,
} from "@/lib/interview/parser";

describe("AI response parser", () => {
  it("parses valid strict JSON feedback", () => {
    const raw = JSON.stringify({
      score: 8,
      strengths: ["Accurate tradeoffs", "Good concrete example"],
      improvements: ["Discuss failure recovery"],
      idealAnswer: "Use idempotency keys paired with transactional outbox.",
    });

    const feedback = parseScoreFeedback(raw);
    expect(feedback).toEqual({
      score: 8,
      strengths: ["Accurate tradeoffs", "Good concrete example"],
      improvements: ["Discuss failure recovery"],
      idealAnswer: "Use idempotency keys paired with transactional outbox.",
    });
  });

  it("clamps out-of-range scores from AI responses", () => {
    const tooHigh = JSON.stringify({
      score: 99,
      strengths: ["Great depth"],
      improvements: ["Be slightly more concise"],
      idealAnswer: "Model response.",
    });
    expect(parseScoreFeedback(tooHigh).score).toBe(10);

    const tooLow = JSON.stringify({
      score: -5,
      strengths: ["Attempted core definition"],
      improvements: ["Add concrete architecture details"],
      idealAnswer: "Model response.",
    });
    expect(parseScoreFeedback(tooLow).score).toBe(1);
  });

  it("extracts JSON wrapped in extra prose and markdown fences", () => {
    const rawWithExtraText = [
      "Sure! Here is my evaluation of the candidate's answer:",
      "",
      "```json",
      "{",
      '  "score": 7,',
      '  "strengths": ["Identified race condition cleanly"],',
      '  "improvements": ["Mention optimistic locking with version numbers"],',
      '  "idealAnswer": "Update rows using WHERE version = $1 and return { updated: true }."',
      "}",
      "```",
      "",
      "Let me know if you want follow-up questions!",
    ].join("\n");

    const parsed = parseScoreFeedback(rawWithExtraText);
    expect(parsed.score).toBe(7);
    expect(parsed.idealAnswer).toContain("{ updated: true }");
  });

  it("extracts JSON surrounded by un-fenced conversational text", () => {
    const raw =
      'Evaluation: {"score": 6, "strengths": ["Clear structure"], "improvements": ["Cover edge cases"], "idealAnswer": "Handle retries with exponential backoff."} End of evaluation.';

    const parsed = parseScoreFeedback(raw);
    expect(parsed.score).toBe(6);
    expect(parsed.strengths).toEqual(["Clear structure"]);
  });

  it("throws AiResponseParseError on invalid or incomplete JSON", () => {
    expect(() => parseScoreFeedback("Not JSON at all")).toThrow(
      AiResponseParseError
    );
    expect(() => parseScoreFeedback("{ invalid json ")).toThrow(
      AiResponseParseError
    );
    expect(() =>
      parseScoreFeedback(
        JSON.stringify({
          score: 8,
          strengths: [],
          improvements: ["Something"],
          idealAnswer: "Ideal",
        })
      )
    ).toThrow(AiResponseParseError);
  });

  it("parses generated questions with extra prose around JSON", () => {
    const raw =
      'Here are the questions:\n{"questions": ["Explain event delegation in the DOM.", "How do you avoid layout thrashing?", "Compare SSR and CSR hydration tradeoffs."]}\nGood luck!';

    const questions = parseGeneratedQuestions(raw, 3);
    expect(questions).toHaveLength(3);
    expect(questions[0]).toBe("Explain event delegation in the DOM.");
  });

  it("strips accidental numbered prefixes and rejects duplicate questions", () => {
    const numbered = JSON.stringify({
      questions: [
        "1. Explain React Server Components.",
        "2) How does streaming SSR work?",
        "• Compare optimistic UI and pessimistic UI.",
      ],
    });
    const parsed = parseGeneratedQuestions(numbered, 3);
    expect(parsed).toEqual([
      "Explain React Server Components.",
      "How does streaming SSR work?",
      "Compare optimistic UI and pessimistic UI.",
    ]);

    const duplicates = JSON.stringify({
      questions: [
        "Explain ACID transactions.",
        "Explain ACID transactions.",
        "What is WAL?",
      ],
    });
    expect(() => parseGeneratedQuestions(duplicates, 3)).toThrow(
      AiResponseParseError
    );
  });
});
