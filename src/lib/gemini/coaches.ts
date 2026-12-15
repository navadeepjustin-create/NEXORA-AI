import { GoogleGenAI } from "@google/genai";
import type { ZodType } from "zod";
import { getCoachBySlug, type CoachSlug } from "@/lib/coaches/catalog";
import {
  chefRecipesSchema,
  codingLabSchema,
  creativityBoardSchema,
  financeStrategySchema,
  fitnessWorkoutSchema,
  languageStudioSchema,
  musicRoutineSchema,
  sportsPlanSchema,
  studyQuizSchema,
} from "@/lib/coaches/schemas";
import { getServerEnv } from "@/lib/env";
import {
  executeWithModelFailover,
  extractInteractionText,
  validateGeminiModel,
  type GeminiClientLike,
} from "@/lib/gemini/client";
import { AiResponseParseError, extractJsonFromText } from "@/lib/interview/parser";

const COACH_TIMEOUT_MS = 35000;

function resolveClient(override?: {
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

interface CoachStructuredSpec {
  schema: ZodType<unknown>;
  jsonSchema: Record<string, unknown>;
  safetyBoundary: string;
  buildPrompt: (mode: string, input: Record<string, unknown>) => string;
}

const STRUCTURED_SPECS: Record<Exclude<CoachSlug, "interview">, CoachStructuredSpec> = {
  chef: {
    schema: chefRecipesSchema,
    safetyBoundary:
      "Always include proper food safety cues (e.g., safe internal cooking temperatures for meats and cross-contamination awareness).",
    jsonSchema: {
      type: "object",
      properties: {
        recipes: {
          type: "array",
          items: {
            type: "object",
            properties: {
              title: { type: "string" },
              cookTime: { type: "string" },
              difficulty: { type: "string" },
              summary: { type: "string" },
              ingredients: { type: "array", items: { type: "string" } },
              steps: { type: "array", items: { type: "string" } },
              chefTip: { type: "string" },
            },
            required: ["title", "cookTime", "difficulty", "summary", "ingredients", "steps", "chefTip"],
          },
        },
      },
      required: ["recipes"],
    },
    buildPrompt: (mode, input) =>
      [
        `Mode: ${mode}`,
        `Ingredients available: ${String(input.ingredients ?? "seasonal pantry staples")}`,
        `Cuisine / dietary preference: ${String(input.cuisine ?? "Any")}`,
        `Max cook time: ${String(input.maxMinutes ?? 30)} minutes`,
        "Generate 2 practical, delicious, distinct recipes using the provided ingredients plus basic staples (oil, salt, pepper). Include exact concise steps and a chefTip.",
      ].join("\n"),
  },
  sports: {
    schema: sportsPlanSchema,
    safetyBoundary:
      "Prioritize warm-ups, progressive intensity, hydration, and injury-prevention boundaries.",
    jsonSchema: {
      type: "object",
      properties: {
        title: { type: "string" },
        focusSummary: { type: "string" },
        drills: {
          type: "array",
          items: {
            type: "object",
            properties: {
              name: { type: "string" },
              duration: { type: "string" },
              intensity: { type: "string" },
              instructions: { type: "string" },
              metric: { type: "string" },
            },
            required: ["name", "duration", "intensity", "instructions", "metric"],
          },
        },
        weeklySchedule: { type: "array", items: { type: "string" } },
      },
      required: ["title", "focusSummary", "drills", "weeklySchedule"],
    },
    buildPrompt: (_mode, input) =>
      [
        `Sport: ${String(input.sport ?? "Basketball")}`,
        `Focus area: ${String(input.focus ?? "Mechanics & Technique")}`,
        `Weekly sessions: ${String(input.daysPerWeek ?? 4)} days/week`,
        "Create a structured practice plan with 4 specific drills (each with duration, intensity, clear instructions, and measurable tracking metric) plus a concise weeklySchedule.",
      ].join("\n"),
  },
  study: {
    schema: studyQuizSchema,
    safetyBoundary:
      "Focus on deep conceptual accuracy, intuitive explanations, and ethical academic learning.",
    jsonSchema: {
      type: "object",
      properties: {
        topic: { type: "string" },
        overview: { type: "string" },
        keyConcepts: { type: "array", items: { type: "string" } },
        questions: {
          type: "array",
          items: {
            type: "object",
            properties: {
              prompt: { type: "string" },
              options: { type: "array", items: { type: "string" } },
              correctIndex: { type: "integer" },
              explanation: { type: "string" },
            },
            required: ["prompt", "options", "correctIndex", "explanation"],
          },
        },
      },
      required: ["topic", "overview", "keyConcepts", "questions"],
    },
    buildPrompt: (mode, input) =>
      [
        `Subject: ${String(input.subject ?? "Computer Science")}`,
        `Topic: ${String(input.topic ?? "Core fundamentals")}`,
        `Level: ${String(input.level ?? "Intermediate")}`,
        `Mode: ${mode}`,
        "Provide a clear overview, 3-4 keyConcepts, and 4 multiple-choice active-recall questions (each with 4 options, zero-based correctIndex 0-3, and crisp explanation).",
      ].join("\n"),
  },
  fitness: {
    schema: fitnessWorkoutSchema,
    safetyBoundary:
      "Provide general, beginner-accessible fitness education with safe posture cues, controlled tempo, and rest reminders; never offer medical diagnosis or extreme regimen advice.",
    jsonSchema: {
      type: "object",
      properties: {
        title: { type: "string" },
        focus: { type: "string" },
        totalMinutes: { type: "integer" },
        exercises: {
          type: "array",
          items: {
            type: "object",
            properties: {
              name: { type: "string" },
              setsReps: { type: "string" },
              restSeconds: { type: "integer" },
              formCue: { type: "string" },
            },
            required: ["name", "setsReps", "restSeconds", "formCue"],
          },
        },
        recoveryTip: { type: "string" },
      },
      required: ["title", "focus", "totalMinutes", "exercises", "recoveryTip"],
    },
    buildPrompt: (_mode, input) =>
      [
        `Goal: ${String(input.goal ?? "Strength")}`,
        `Equipment: ${String(input.equipment ?? "Dumbbells")}`,
        `Duration: ${String(input.minutes ?? 35)} minutes`,
        "Generate a safe, balanced workout with 5 exercises, setsReps, restSeconds, formCue, and a recoveryTip.",
      ].join("\n"),
  },
  coding: {
    schema: codingLabSchema,
    safetyBoundary:
      "Write safe, bug-free, idiomatic code examples without insecure patterns or vulnerabilities.",
    jsonSchema: {
      type: "object",
      properties: {
        title: { type: "string" },
        summary: { type: "string" },
        language: { type: "string" },
        challengeOrAnalysis: { type: "string" },
        keyPoints: { type: "array", items: { type: "string" } },
        complexityNote: { type: "string" },
        exampleSnippet: { type: "string" },
      },
      required: [
        "title",
        "summary",
        "language",
        "challengeOrAnalysis",
        "keyPoints",
        "complexityNote",
        "exampleSnippet",
      ],
    },
    buildPrompt: (mode, input) =>
      mode === "explain"
        ? [
            `Learning Path / Context: ${String(input.track ?? "TypeScript Patterns")}`,
            "Explain and review the following code snippet for correctness, edge cases, complexity, and cleaner idiomatic patterns:",
            String(input.code ?? ""),
          ].join("\n")
        : [
            `Learning Path: ${String(input.track ?? "Algorithms & DS")}`,
            `Difficulty: ${String(input.difficulty ?? "Medium")}`,
            "Create a practical coding challenge with clear problem statement, constraints, keyPoints/hints, complexityNote target, and a starter or reference exampleSnippet.",
          ].join("\n"),
  },
  language: {
    schema: languageStudioSchema,
    safetyBoundary:
      "Teach respectful, natural everyday phrasing with clear pronunciation and cultural context.",
    jsonSchema: {
      type: "object",
      properties: {
        scenarioTitle: { type: "string" },
        grammarFocus: { type: "string" },
        phrases: {
          type: "array",
          items: {
            type: "object",
            properties: {
              target: { type: "string" },
              phonetic: { type: "string" },
              translation: { type: "string" },
              usageTip: { type: "string" },
            },
            required: ["target", "phonetic", "translation", "usageTip"],
          },
        },
        culturalNote: { type: "string" },
      },
      required: ["scenarioTitle", "grammarFocus", "phrases", "culturalNote"],
    },
    buildPrompt: (_mode, input) =>
      [
        `Target Language: ${String(input.language ?? "Spanish")}`,
        `CEFR Level: ${String(input.level ?? "A2")}`,
        `Scenario: ${String(input.scenario ?? "Daily Conversation")}`,
        "Provide 5 high-utility natural phrases for this scenario with phonetic guide, English translation, usageTip, grammarFocus, and culturalNote.",
      ].join("\n"),
  },
  finance: {
    schema: financeStrategySchema,
    safetyBoundary:
      "Provide purely educational personal-finance concepts and budgeting literacy; clearly note this is not licensed investment, tax, or legal advice.",
    jsonSchema: {
      type: "object",
      properties: {
        headline: { type: "string" },
        actionSteps: {
          type: "array",
          items: {
            type: "object",
            properties: {
              title: { type: "string" },
              impact: { type: "string" },
              detail: { type: "string" },
            },
            required: ["title", "impact", "detail"],
          },
        },
        riskNote: { type: "string" },
      },
      required: ["headline", "actionSteps", "riskNote"],
    },
    buildPrompt: (_mode, input) =>
      [
        `Focus: ${String(input.focus ?? "Budget Allocation")}`,
        `Monthly take-home income: $${String(input.monthlyIncome ?? 5000)}`,
        `Needs percentage: ${String(input.needsPct ?? 50)}%`,
        `Savings/investing percentage: ${String(input.savingsPct ?? 20)}%`,
        "Give an educational personal finance breakdown with 3 concrete actionSteps and a clear riskNote.",
      ].join("\n"),
  },
  music: {
    schema: musicRoutineSchema,
    safetyBoundary:
      "Encourage ergonomic posture, relaxed hand/vocal technique, and steady tempo progression.",
    jsonSchema: {
      type: "object",
      properties: {
        title: { type: "string" },
        bpmSuggested: { type: "integer" },
        warmups: {
          type: "array",
          items: {
            type: "object",
            properties: {
              name: { type: "string" },
              minutes: { type: "integer" },
              instruction: { type: "string" },
            },
            required: ["name", "minutes", "instruction"],
          },
        },
        theoryFocus: { type: "string" },
        practiceTip: { type: "string" },
      },
      required: ["title", "bpmSuggested", "warmups", "theoryFocus", "practiceTip"],
    },
    buildPrompt: (_mode, input) =>
      [
        `Instrument / Track: ${String(input.instrument ?? "Guitar")}`,
        `Skill Level: ${String(input.level ?? "Intermediate")}`,
        `Target Tempo: ${String(input.bpm ?? 92)} BPM`,
        "Design a structured 3-part practice routine with realistic warmups, a practical theoryFocus, and a practiceTip.",
      ].join("\n"),
  },
  creativity: {
    schema: creativityBoardSchema,
    safetyBoundary:
      "Promote original human-centered ideation and constructive creative synthesis.",
    jsonSchema: {
      type: "object",
      properties: {
        frameworkUsed: { type: "string" },
        centralTheme: { type: "string" },
        angles: {
          type: "array",
          items: {
            type: "object",
            properties: {
              title: { type: "string" },
              hook: { type: "string" },
              promptExercise: { type: "string" },
            },
            required: ["title", "hook", "promptExercise"],
          },
        },
        constraintChallenge: { type: "string" },
      },
      required: ["frameworkUsed", "centralTheme", "angles", "constraintChallenge"],
    },
    buildPrompt: (_mode, input) =>
      [
        `Creative Medium: ${String(input.medium ?? "Storytelling & Writing")}`,
        `Framework: ${String(input.framework ?? "SCAMPER")}`,
        `Topic or Idea Seed: ${String(input.topic ?? "A product launch story")}`,
        "Generate 3 distinct creative angles (each with title, compelling hook, and a 5-minute promptExercise) plus a constraintChallenge.",
      ].join("\n"),
  },
};

export async function generateCoachArtifact(params: {
  coachSlug: Exclude<CoachSlug, "interview">;
  mode: string;
  input: Record<string, unknown>;
  aiClient?: GeminiClientLike;
  model?: string;
  fallbackModel?: string;
}): Promise<unknown> {
  const coach = getCoachBySlug(params.coachSlug);
  const spec = STRUCTURED_SPECS[params.coachSlug];
  if (!coach || !spec) {
    throw new Error(`Unsupported coach generator: ${params.coachSlug}`);
  }

  const { client, model, fallbackModel } = resolveClient({
    aiClient: params.aiClient,
    model: params.model,
    fallbackModel: params.fallbackModel,
  });

  const prompt = spec.buildPrompt(params.mode, params.input);

  return executeWithModelFailover({
    model,
    fallbackModel,
    maxRetries: 2,
    runForModel: async (targetModel) => {
      const interaction = await client.interactions.create(
        {
          model: targetModel,
          system_instruction: `${coach.systemPersona} ${spec.safetyBoundary} Return strictly valid JSON matching the requested schema.`,
          input: prompt,
          store: false,
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema: spec.jsonSchema,
          },
        },
        {
          timeout_ms: COACH_TIMEOUT_MS,
          maxRetries: 0,
          retries: { strategy: "none" },
        }
      );

      const parsedJson = extractJsonFromText(
        extractInteractionText(interaction)
      );
      const validated = spec.schema.safeParse(parsedJson);
      if (!validated.success) {
        throw new AiResponseParseError(
          `Coach output failed schema validation: ${validated.error.issues[0]?.message ?? "invalid payload"}`
        );
      }
      return validated.data;
    },
  });
}

export async function runCoachChatTurn(params: {
  coachSlug: CoachSlug;
  messages: Array<{ role: "user" | "assistant"; content: string }>;
  context?: string;
  aiClient?: GeminiClientLike;
  model?: string;
  fallbackModel?: string;
}): Promise<string> {
  const coach = getCoachBySlug(params.coachSlug);
  if (!coach) {
    throw new Error(`Unknown coach: ${params.coachSlug}`);
  }

  const { client, model, fallbackModel } = resolveClient({
    aiClient: params.aiClient,
    model: params.model,
    fallbackModel: params.fallbackModel,
  });

  const transcript = params.messages
    .map((m) => `${m.role === "user" ? "User" : "Coach"}: ${m.content}`)
    .join("\n\n");

  const input = [
    params.context ? `Current Workspace Context:\n${params.context}\n` : "",
    "Conversation History:",
    transcript,
    "",
    "Respond as the Coach cleanly, concisely, and actionably.",
  ]
    .filter(Boolean)
    .join("\n");

  return executeWithModelFailover({
    model,
    fallbackModel,
    maxRetries: 2,
    runForModel: async (targetModel) => {
      const interaction = await client.interactions.create(
        {
          model: targetModel,
          system_instruction: coach.systemPersona,
          input,
          store: false,
        },
        {
          timeout_ms: COACH_TIMEOUT_MS,
          maxRetries: 0,
          retries: { strategy: "none" },
        }
      );

      const text = extractInteractionText(interaction).trim();
      if (!text) {
        throw new Error("Coach returned an empty reply.");
      }
      return text;
    },
  });
}
