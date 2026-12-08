import { GoogleGenAI } from "@google/genai";
import { getServerEnv } from "@/lib/env";
import {
  parseGeneratedQuestions,
  parseScoreFeedback,
} from "@/lib/interview/parser";
import type {
  AnswerFeedback,
  InterviewDifficulty,
  InterviewRole,
  QuestionCount,
} from "@/types/database";

export interface GeminiClientLike {
  interactions: {
    create: (params: {
      model: string;
      input: string;
      system_instruction?: string;
      store?: boolean;
      response_format?: {
        type: "text";
        mime_type: "application/json";
        schema: Record<string, unknown>;
      };
    }) => Promise<{ output_text?: string | null }>;
  };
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
      items: { type: "string" },
      description: "Concrete strengths demonstrated in the candidate answer.",
    },
    improvements: {
      type: "array",
      items: { type: "string" },
      description: "Specific gaps or actionable areas for improvement.",
    },
    idealAnswer: {
      type: "string",
      description: "A concise, high-bar model answer for comparison.",
    },
  },
  required: ["score", "strengths", "improvements", "idealAnswer"],
};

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
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("Gemini request failed after retries.");
}

function resolveGeminiConfig(override?: {
  aiClient?: GeminiClientLike;
  model?: string;
}) {
  if (override?.aiClient && override?.model) {
    return { client: override.aiClient, model: override.model };
  }

  const env = getServerEnv();
  return {
    client:
      override?.aiClient ??
      (new GoogleGenAI({ apiKey: env.GEMINI_API_KEY }) as unknown as GeminiClientLike),
    model: override?.model ?? env.GEMINI_MODEL,
  };
}

export async function generateInterviewQuestions(params: {
  role: InterviewRole;
  difficulty: InterviewDifficulty;
  questionCount: QuestionCount;
  aiClient?: GeminiClientLike;
  model?: string;
}): Promise<string[]> {
  const { client, model } = resolveGeminiConfig({
    aiClient: params.aiClient,
    model: params.model,
  });

  const systemInstruction =
    "You are an expert technical interviewer. Generate realistic, distinct, open-ended interview questions calibrated to the candidate's target role and difficulty. Return strictly JSON matching the provided schema.";

  const prompt = [
    `Generate exactly ${params.questionCount} interview questions for a ${params.difficulty}-level ${params.role} engineer interview.`,
    "Requirements:",
    "- Progress naturally from foundational/practical design to deeper debugging, architecture, or tradeoff scenarios.",
    "- Each question must be concise (1–3 sentences) and directly answerable verbally or in text in ~3 minutes.",
    "- Do not number the questions in the text strings.",
    `Return JSON with a "questions" array of length ${params.questionCount}.`,
  ].join("\n");

  return withRetries(async () => {
    const interaction = await client.interactions.create({
      model,
      system_instruction: systemInstruction,
      input: prompt,
      store: false,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: QUESTIONS_JSON_SCHEMA,
      },
    });

    return parseGeneratedQuestions(
      interaction.output_text ?? "",
      params.questionCount
    );
  }, 2);
}

export async function scoreInterviewAnswer(params: {
  role: InterviewRole;
  difficulty: InterviewDifficulty;
  question: string;
  answer: string;
  aiClient?: GeminiClientLike;
  model?: string;
}): Promise<AnswerFeedback> {
  const { client, model } = resolveGeminiConfig({
    aiClient: params.aiClient,
    model: params.model,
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
    "- strengths: 1-4 concise bullet strings highlighting what the candidate got right",
    "- improvements: 1-4 concise, actionable strings explaining missing depth or inaccuracies",
    "- idealAnswer: a clear, structured ideal response (4-7 sentences) the candidate can learn from",
  ].join("\n");

  return withRetries(async () => {
    const interaction = await client.interactions.create({
      model,
      system_instruction: systemInstruction,
      input: prompt,
      store: false,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: SCORE_JSON_SCHEMA,
      },
    });

    return parseScoreFeedback(interaction.output_text ?? "");
  }, 2);
}
