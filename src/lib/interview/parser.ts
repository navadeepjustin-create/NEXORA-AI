import {
  answerFeedbackSchema,
  generatedQuestionsSchema,
} from "@/lib/interview/schemas";
import type { AnswerFeedback } from "@/types/database";

export class AiResponseParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AiResponseParseError";
  }
}

function tryParseJson(candidate: string): unknown | undefined {
  try {
    return JSON.parse(candidate);
  } catch {
    return undefined;
  }
}

function findBalancedJsonSegments(text: string): string[] {
  const segments: string[] = [];

  for (let start = 0; start < text.length; start++) {
    const ch = text[start];
    if (ch !== "{" && ch !== "[") {
      continue;
    }

    const stack: string[] = [ch === "{" ? "}" : "]"];
    let inString = false;
    let escaped = false;

    for (let i = start + 1; i < text.length; i++) {
      const current = text[i];

      if (inString) {
        if (escaped) {
          escaped = false;
        } else if (current === "\\") {
          escaped = true;
        } else if (current === '"') {
          inString = false;
        }
        continue;
      }

      if (current === '"') {
        inString = true;
      } else if (current === "{") {
        stack.push("}");
      } else if (current === "[") {
        stack.push("]");
      } else if (current === "}" || current === "]") {
        if (stack[stack.length - 1] !== current) {
          break;
        }
        stack.pop();
        if (stack.length === 0) {
          segments.push(text.slice(start, i + 1));
          break;
        }
      }
    }
  }

  return segments;
}

export function extractJsonFromText(rawText: string): unknown {
  const trimmed = rawText.trim();
  if (!trimmed) {
    throw new AiResponseParseError("AI returned an empty response.");
  }

  const direct = tryParseJson(trimmed);
  if (direct !== undefined) {
    return direct;
  }

  const fenceMatches = trimmed.matchAll(/```(?:json)?\s*([\s\S]*?)\s*```/gi);
  for (const match of fenceMatches) {
    const inside = match[1]?.trim();
    if (!inside) continue;
    const parsedFence = tryParseJson(inside);
    if (parsedFence !== undefined) {
      return parsedFence;
    }
  }

  const segments = findBalancedJsonSegments(trimmed);
  for (const segment of segments) {
    const parsedSegment = tryParseJson(segment);
    if (parsedSegment !== undefined) {
      return parsedSegment;
    }
  }

  throw new AiResponseParseError(
    "AI response did not contain a valid JSON payload."
  );
}

export function parseScoreFeedback(rawText: string): AnswerFeedback {
  const jsonPayload = extractJsonFromText(rawText);
  const parsed = answerFeedbackSchema.safeParse(jsonPayload);

  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join(".") || "root"}: ${issue.message}`)
      .join("; ");
    throw new AiResponseParseError(
      `AI scoring payload failed schema validation (${details}).`
    );
  }

  return parsed.data;
}

export function parseGeneratedQuestions(
  rawText: string,
  expectedCount: number
): string[] {
  const jsonPayload = extractJsonFromText(rawText);
  const normalized = Array.isArray(jsonPayload)
    ? { questions: jsonPayload }
    : jsonPayload;

  const parsed = generatedQuestionsSchema.safeParse(normalized);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join(".") || "root"}: ${issue.message}`)
      .join("; ");
    throw new AiResponseParseError(
      `AI question payload failed schema validation (${details}).`
    );
  }

  if (parsed.data.questions.length < expectedCount) {
    throw new AiResponseParseError(
      `Expected at least ${expectedCount} interview questions, received ${parsed.data.questions.length}.`
    );
  }

  return parsed.data.questions.slice(0, expectedCount);
}
