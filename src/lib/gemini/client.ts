import { GoogleGenAI } from "@google/genai";
import { geminiModelSchema, getServerEnv } from "@/lib/env";
import {
  AiResponseParseError,
  parseGeneratedQuestions,
  parseScoreFeedback,
} from "@/lib/interview/parser";
import type {
  AnswerFeedback,
  InterviewDifficulty,
  InterviewRole,
  QuestionCount,
} from "@/types/database";

export interface GeminiRequestOptionsLike {
  timeout_ms?: number;
  maxRetries?: number;
  retries?: { strategy: "none" };
}

export interface GeminiInteractionResponseLike {
  output_text?: string | null;
  steps?: Array<{
    type?: string;
    content?: Array<{ type?: string; text?: string }>;
  }>;
}

export interface GeminiClientLike {
  interactions: {
    create: (
      params: {
        model: string;
        input: string;
        system_instruction?: string;
        store?: boolean;
        response_format?: {
          type: "text";
          mime_type: "application/json";
          schema: Record<string, unknown>;
        };
      },
      options?: GeminiRequestOptionsLike
    ) => Promise<GeminiInteractionResponseLike>;
  };
}

export class GeminiServiceError extends Error {
  readonly statusCode: 429 | 502 | 503;

  constructor(message: string, statusCode: 429 | 502 | 503 = 502) {
    super(message);
    this.name = "GeminiServiceError";
    this.statusCode = statusCode;
  }
}

const QUESTIONS_JSON_SCHEMA: Record<string, unknown> = {
  type: "object",
  properties: {
    questions: {
      type: "array",
      items: { type: "string" },
      description: "Ordered list of tailored technical interview questions.",
    },
  },
  required: ["questions"],
};

const SCORE_JSON_SCHEMA: Record<string, unknown> = {
  type: "object",
  properties: {
    score: {
      type: "integer",
      minimum: 1,
      maximum: 10,
      description: "Overall score from 1 (poor) to 10 (outstanding).",
    },
    strengths: {
      type: "array",
      minItems: 1,
      items: { type: "string" },
      description:
        "At least 1 concrete strength or positive observation demonstrated in the candidate answer.",
    },
    improvements: {
      type: "array",
      minItems: 1,
      items: { type: "string" },
      description:
        "At least 1 specific gap, tradeoff, or actionable area for improvement.",
    },
    idealAnswer: {
      type: "string",
      description: "A concise, high-bar model answer for comparison.",
    },
  },
  required: ["score", "strengths", "improvements", "idealAnswer"],
};

const DEFAULT_TIMEOUT_MS = 35000;

export function validateGeminiModel(model: string): string {
  const parsed = geminiModelSchema.safeParse(model);
  if (!parsed.success) {
    throw new Error(
      `Invalid GEMINI_MODEL (${model || "unset"}): ${parsed.error.issues[0]?.message ?? "Invalid model"}`
    );
  }
  return parsed.data;
}

export function extractInteractionText(
  interaction: GeminiInteractionResponseLike | null | undefined
): string {
  if (!interaction) return "";
  if (typeof interaction.output_text === "string" && interaction.output_text.trim()) {
    return interaction.output_text;
  }

  if (Array.isArray(interaction.steps)) {
    const texts: string[] = [];
    for (const step of interaction.steps) {
      if (step?.type === "model_output" && Array.isArray(step.content)) {
        for (const part of step.content) {
          if (part?.type === "text" && typeof part.text === "string") {
            texts.push(part.text);
          }
        }
      }
    }
    return texts.join("");
  }

  return "";
}

function getHttpStatusFromError(error: unknown): number | null {
  if (typeof error === "object" && error !== null) {
    const maybeStatus = (error as { status?: unknown; statusCode?: unknown }).status ??
      (error as { statusCode?: unknown }).statusCode;
    if (typeof maybeStatus === "number") {
      return maybeStatus;
    }
  }
  const msg = error instanceof Error ? error.message : String(error);
  const match = msg.match(/\b(404|429|500|502|503|504)\b/);
  return match ? Number(match[1]) : null;
}

function isFailoverEligibleError(error: unknown): boolean {
  const status = getHttpStatusFromError(error);
  return status === 429 || status === 503 || status === 404;
}

function toGeminiServiceError(error: unknown): GeminiServiceError {
  if (error instanceof GeminiServiceError) {
    return error;
  }
  const status = getHttpStatusFromError(error);
  if (status === 429) {
    return new GeminiServiceError(
      "AI capacity rate limit reached temporarily. Please wait a moment and try again.",
      429
    );
  }
  if (status === 503) {
    return new GeminiServiceError(
      "The AI model is experiencing high demand right now. Please try again in a few seconds.",
      503
    );
  }
  if (error instanceof AiResponseParseError) {
    return new GeminiServiceError(
      "The AI returned an unexpected response format. Please try again.",
      502
    );
  }
  return new GeminiServiceError(
    "Unable to reach the AI coach right now. Please try again.",
    502
  );
}

export async function withRetries<T>(
  operation: (attempt: number) => Promise<T>,
  maxRetries = 2
): Promise<T> {
  let lastError: unknown;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await operation(attempt);
    } catch (error) {
      lastError = error;
      if (getHttpStatusFromError(error) === 429) {
        break;
      }
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("Gemini request failed after retries.");
}

function resolveGeminiConfig(override?: {
  aiClient?: GeminiClientLike;
  model?: string;
  fallbackModel?: string;
}) {
  if (override?.aiClient && override?.model) {
    return {
      client: override.aiClient,
      model: validateGeminiModel(override.model),
      fallbackModel: override.fallbackModel
        ? validateGeminiModel(override.fallbackModel)
        : undefined,
    };
  }

  const env = getServerEnv();
  return {
    client:
      override?.aiClient ??
      (new GoogleGenAI({ apiKey: env.GEMINI_API_KEY }) as unknown as GeminiClientLike),
    model: validateGeminiModel(override?.model ?? env.GEMINI_MODEL),
    fallbackModel:
      override?.fallbackModel ?? env.GEMINI_FALLBACK_MODEL ?? undefined,
  };
}

export async function executeWithModelFailover<T>(params: {
  model: string;
  fallbackModel?: string;
  maxRetries?: number;
  runForModel: (targetModel: string) => Promise<T>;
}): Promise<T> {
  const retries = params.maxRetries ?? 2;

  try {
    return await withRetries(() => params.runForModel(params.model), retries);
  } catch (primaryError) {
    if (
      params.fallbackModel &&
      params.fallbackModel !== params.model &&
      isFailoverEligibleError(primaryError)
    ) {
      try {
        return await withRetries(
          () => params.runForModel(params.fallbackModel as string),
          1
        );
      } catch (fallbackError) {
        throw toGeminiServiceError(fallbackError);
      }
    }
    throw toGeminiServiceError(primaryError);
  }
}

export async function testGeminiConnection(override?: {
  aiClient?: GeminiClientLike;
  model?: string;
  fallbackModel?: string;
}): Promise<
  { ok: true; model: string } | { ok: false; model: string | null; error: string }
> {
  try {
    const { client, model, fallbackModel } = resolveGeminiConfig(override);
    let activeModel = model;

    await executeWithModelFailover({
      model,
      fallbackModel,
      maxRetries: 1,
      runForModel: async (targetModel) => {
        activeModel = targetModel;
        const interaction = await client.interactions.create(
          {
            model: targetModel,
            input: "Reply with the single word OK.",
            store: false,
          },
          { timeout_ms: DEFAULT_TIMEOUT_MS, maxRetries: 0, retries: { strategy: "none" } }
        );
        const text = extractInteractionText(interaction);
        if (!text.trim()) {
          throw new Error("Gemini returned an empty health check response.");
        }
        return text;
      },
    });

    return { ok: true, model: activeModel };
  } catch (error) {
    const rawModel =
      override?.model ?? process.env.GEMINI_MODEL?.trim() ?? null;
    return {
      ok: false,
      model: rawModel || null,
      error:
        error instanceof Error
          ? error.message
          : "Unable to connect to Gemini API.",
    };
  }
}

export async function generateInterviewQuestions(params: {
  role: InterviewRole;
  difficulty: InterviewDifficulty;
  questionCount: QuestionCount;
  aiClient?: GeminiClientLike;
  model?: string;
  fallbackModel?: string;
}): Promise<string[]> {
  const { client, model, fallbackModel } = resolveGeminiConfig({
    aiClient: params.aiClient,
    model: params.model,
    fallbackModel: params.fallbackModel,
  });

  const systemInstruction =
    "You are an expert technical interviewer. Generate realistic, distinct, open-ended interview questions calibrated to the candidate's target role and difficulty. Return strictly JSON matching the provided schema.";

  const prompt = [
    `Generate exactly ${params.questionCount} distinct interview questions for a ${params.difficulty}-level ${params.role} engineer interview.`,
    "Requirements:",
    "- Progress naturally from foundational/practical design to deeper debugging, architecture, or tradeoff scenarios.",
    "- Every question must be specific to the selected role and difficulty.",
    "- Each question must be concise (1–3 sentences) and directly answerable verbally or in text in ~3 minutes.",
    "- Do not prefix questions with numbers or bullets.",
    `Return valid JSON with a "questions" array of exact length ${params.questionCount}.`,
  ].join("\n");

  return executeWithModelFailover({
    model,
    fallbackModel,
    maxRetries: 2,
    runForModel: async (targetModel) => {
      const interaction = await client.interactions.create(
        {
          model: targetModel,
          system_instruction: systemInstruction,
          input: prompt,
          store: false,
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema: QUESTIONS_JSON_SCHEMA,
          },
        },
        { timeout_ms: DEFAULT_TIMEOUT_MS, maxRetries: 0, retries: { strategy: "none" } }
      );

      return parseGeneratedQuestions(
        extractInteractionText(interaction),
        params.questionCount
      );
    },
  });
}

export async function scoreInterviewAnswer(params: {
  role: InterviewRole;
  difficulty: InterviewDifficulty;
  question: string;
  answer: string;
  aiClient?: GeminiClientLike;
  model?: string;
  fallbackModel?: string;
}): Promise<AnswerFeedback> {
  const { client, model, fallbackModel } = resolveGeminiConfig({
    aiClient: params.aiClient,
    model: params.model,
    fallbackModel: params.fallbackModel,
  });

  const systemInstruction =
    "You are a calibrated, constructive senior engineering interviewer evaluating a candidate's response. Grade fairly based on technical accuracy, clarity, tradeoffs, and completeness for the stated role and difficulty. Always return strict JSON matching the schema.";

  const prompt = [
    `Role: ${params.role}`,
    `Difficulty: ${params.difficulty}`,
    `Question: ${params.question}`,
    `Candidate Answer: ${params.answer}`,
    "",
    "Evaluate the candidate's answer and return JSON with:",
    "- score: integer 1-10",
    "- strengths: 1-4 concise bullet strings highlighting what the candidate got right (always include at least 1 string, even for brief answers)",
    "- improvements: 1-4 concise, actionable strings explaining missing depth, edge cases, or inaccuracies (always include at least 1 string)",
    "- idealAnswer: a clear, structured ideal response (4-7 sentences) the candidate can learn from",
  ].join("\n");

  return executeWithModelFailover({
    model,
    fallbackModel,
    maxRetries: 2,
    runForModel: async (targetModel) => {
      const interaction = await client.interactions.create(
        {
          model: targetModel,
          system_instruction: systemInstruction,
          input: prompt,
          store: false,
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema: SCORE_JSON_SCHEMA,
          },
        },
        { timeout_ms: DEFAULT_TIMEOUT_MS, maxRetries: 0, retries: { strategy: "none" } }
      );

      return parseScoreFeedback(extractInteractionText(interaction));
    },
  });
}
