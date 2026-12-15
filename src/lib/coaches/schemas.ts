import { z } from "zod";
import { COACH_SLUGS } from "@/lib/coaches/catalog";

export const coachSlugSchema = z.enum(COACH_SLUGS);

export const coachChatMessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().trim().min(1).max(6000),
});

export const coachChatRequestSchema = z.object({
  coachSlug: coachSlugSchema,
  messages: z.array(coachChatMessageSchema).min(1).max(30),
  context: z.string().trim().max(2000).optional(),
});

export const coachGenerateRequestSchema = z.object({
  coachSlug: coachSlugSchema,
  mode: z.string().trim().min(1).max(64),
  input: z.record(z.string(), z.unknown()),
});

export const chefRecipesSchema = z.object({
  recipes: z
    .array(
      z.object({
        title: z.string().trim().min(1),
        cookTime: z.string().trim().min(1),
        difficulty: z.string().trim().min(1),
        summary: z.string().trim().min(1),
        ingredients: z.array(z.string().trim().min(1)).min(1),
        steps: z.array(z.string().trim().min(1)).min(1),
        chefTip: z.string().trim().min(1),
      })
    )
    .min(1)
    .max(4),
});

export const sportsPlanSchema = z.object({
  title: z.string().trim().min(1),
  focusSummary: z.string().trim().min(1),
  drills: z
    .array(
      z.object({
        name: z.string().trim().min(1),
        duration: z.string().trim().min(1),
        intensity: z.string().trim().min(1),
        instructions: z.string().trim().min(1),
        metric: z.string().trim().min(1),
      })
    )
    .min(1)
    .max(8),
  weeklySchedule: z.array(z.string().trim().min(1)).min(1).max(7),
});

export const studyQuizSchema = z.object({
  topic: z.string().trim().min(1),
  overview: z.string().trim().min(1),
  keyConcepts: z.array(z.string().trim().min(1)).min(1).max(6),
  questions: z
    .array(
      z.object({
        prompt: z.string().trim().min(1),
        options: z.array(z.string().trim().min(1)).min(2).max(5),
        correctIndex: z.number().int().min(0).max(4),
        explanation: z.string().trim().min(1),
      })
    )
    .min(1)
    .max(6),
});

export const fitnessWorkoutSchema = z.object({
  title: z.string().trim().min(1),
  focus: z.string().trim().min(1),
  totalMinutes: z.number().int().min(5).max(180),
  exercises: z
    .array(
      z.object({
        name: z.string().trim().min(1),
        setsReps: z.string().trim().min(1),
        restSeconds: z.number().int().min(0).max(300),
        formCue: z.string().trim().min(1),
      })
    )
    .min(1)
    .max(10),
  recoveryTip: z.string().trim().min(1),
});

export const codingLabSchema = z.object({
  title: z.string().trim().min(1),
  summary: z.string().trim().min(1),
  language: z.string().trim().min(1),
  challengeOrAnalysis: z.string().trim().min(1),
  keyPoints: z.array(z.string().trim().min(1)).min(1).max(8),
  complexityNote: z.string().trim().min(1),
  exampleSnippet: z.string().trim().min(1),
});

export const languageStudioSchema = z.object({
  scenarioTitle: z.string().trim().min(1),
  grammarFocus: z.string().trim().min(1),
  phrases: z
    .array(
      z.object({
        target: z.string().trim().min(1),
        phonetic: z.string().trim().min(1),
        translation: z.string().trim().min(1),
        usageTip: z.string().trim().min(1),
      })
    )
    .min(1)
    .max(8),
  culturalNote: z.string().trim().min(1),
});

export const financeStrategySchema = z.object({
  headline: z.string().trim().min(1),
  actionSteps: z
    .array(
      z.object({
        title: z.string().trim().min(1),
        impact: z.string().trim().min(1),
        detail: z.string().trim().min(1),
      })
    )
    .min(1)
    .max(6),
  riskNote: z.string().trim().min(1),
});

export const musicRoutineSchema = z.object({
  title: z.string().trim().min(1),
  bpmSuggested: z.number().int().min(30).max(260),
  warmups: z
    .array(
      z.object({
        name: z.string().trim().min(1),
        minutes: z.number().int().min(1).max(90),
        instruction: z.string().trim().min(1),
      })
    )
    .min(1)
    .max(6),
  theoryFocus: z.string().trim().min(1),
  practiceTip: z.string().trim().min(1),
});

export const creativityBoardSchema = z.object({
  frameworkUsed: z.string().trim().min(1),
  centralTheme: z.string().trim().min(1),
  angles: z
    .array(
      z.object({
        title: z.string().trim().min(1),
        hook: z.string().trim().min(1),
        promptExercise: z.string().trim().min(1),
      })
    )
    .min(1)
    .max(6),
  constraintChallenge: z.string().trim().min(1),
});

export type ChefRecipesOutput = z.infer<typeof chefRecipesSchema>;
export type SportsPlanOutput = z.infer<typeof sportsPlanSchema>;
export type StudyQuizOutput = z.infer<typeof studyQuizSchema>;
export type FitnessWorkoutOutput = z.infer<typeof fitnessWorkoutSchema>;
export type CodingLabOutput = z.infer<typeof codingLabSchema>;
export type LanguageStudioOutput = z.infer<typeof languageStudioSchema>;
export type FinanceStrategyOutput = z.infer<typeof financeStrategySchema>;
export type MusicRoutineOutput = z.infer<typeof musicRoutineSchema>;
export type CreativityBoardOutput = z.infer<typeof creativityBoardSchema>;
