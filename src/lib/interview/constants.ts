import type {
  InterviewDifficulty,
  InterviewRole,
  QuestionCount,
} from "@/types/database";

export const ROLE_OPTIONS: Array<{
  value: InterviewRole;
  label: string;
  tagline: string;
}> = [
  {
    value: "Frontend",
    label: "Frontend",
    tagline: "React, browser rendering, state, accessibility & web perf",
  },
  {
    value: "Backend",
    label: "Backend",
    tagline: "APIs, databases, caching, concurrency & distributed systems",
  },
  {
    value: "Full-stack",
    label: "Full-stack",
    tagline: "End-to-end architecture, auth, data modeling & tradeoffs",
  },
  {
    value: "Data",
    label: "Data",
    tagline: "SQL, pipelines, data modeling, analytics & experimentation",
  },
  {
    value: "DevOps",
    label: "DevOps",
    tagline: "CI/CD, containers, observability, reliability & cloud infra",
  },
];

export const DIFFICULTY_OPTIONS: Array<{
  value: InterviewDifficulty;
  label: string;
  description: string;
}> = [
  {
    value: "Easy",
    label: "Easy",
    description: "Core fundamentals and clear practical examples",
  },
  {
    value: "Medium",
    label: "Medium",
    description: "Production tradeoffs, debugging, and system design",
  },
  {
    value: "Hard",
    label: "Hard",
    description: "Deep architecture, edge cases, and high-scale constraints",
  },
];

export const QUESTION_COUNT_OPTIONS: Array<{
  value: QuestionCount;
  label: string;
  estimate: string;
}> = [
  { value: 3, label: "3 questions", estimate: "~10 min quick drill" },
  { value: 5, label: "5 questions", estimate: "~15 min standard round" },
  { value: 8, label: "8 questions", estimate: "~25 min full mock" },
];

export const QUESTION_TIMER_SECONDS = 180;
export const MAX_SESSIONS_PER_24_HOURS = 10;
export const RATE_LIMIT_WINDOW_HOURS = 24;
