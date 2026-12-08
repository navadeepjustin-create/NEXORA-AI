import { z } from "zod";
import {
  INTERVIEW_DIFFICULTIES,
  INTERVIEW_ROLES,
  type AnswerFeedback,
} from "@/types/database";

export function clampScore(score: number): number {
  if (!Number.isFinite(score)) {
    throw new RangeError("Score must be a finite number");
  }
  return Math.min(10, Math.max(1, Math.round(score)));
}

export const startInterviewSchema = z.object({
  role: z.enum(INTERVIEW_ROLES),
  difficulty: z.enum(INTERVIEW_DIFFICULTIES),
  questionCount: z.union([z.literal(3), z.literal(5), z.literal(8)]),
});

export type StartInterviewInput = z.infer<typeof startInterviewSchema>;

export const scoreAnswerRequestSchema = z.object({
  sessionId: z.string().uuid("Invalid interview session ID"),
  position: z.number().int().min(1).max(8),
  answer: z
    .string()
    .trim()
    .min(1, "Please enter or dictate an answer before submitting.")
    .max(12000, "Answer cannot exceed 12,000 characters."),
});

export type ScoreAnswerRequestInput = z.infer<typeof scoreAnswerRequestSchema>;

export const generatedQuestionsSchema = z.object({
  questions: z
    .array(z.string().trim().min(8, "Generated question is too short"))
    .min(1, "At least one question is required")
    .max(12),
});

export const answerFeedbackSchema: z.ZodType<AnswerFeedback> = z.object({
  score: z
    .number()
    .refine(Number.isFinite, "Score must be a finite number")
    .transform((value) => clampScore(value)),
  strengths: z
    .array(z.string().trim().min(1, "Strength item cannot be empty"))
    .min(1, "At least one strength is required")
    .max(6),
  improvements: z
    .array(z.string().trim().min(1, "Improvement item cannot be empty"))
    .min(1, "At least one improvement is required")
    .max(6),
  idealAnswer: z
    .string()
    .trim()
    .min(1, "Ideal answer cannot be empty")
    .max(6000),
});
