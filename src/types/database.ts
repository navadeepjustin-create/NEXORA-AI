export const INTERVIEW_ROLES = [
  "Frontend",
  "Backend",
  "Full-stack",
  "Data",
  "DevOps",
] as const;

export type InterviewRole = (typeof INTERVIEW_ROLES)[number];

export const INTERVIEW_DIFFICULTIES = ["Easy", "Medium", "Hard"] as const;

export type InterviewDifficulty = (typeof INTERVIEW_DIFFICULTIES)[number];

export const QUESTION_COUNTS = [3, 5, 8] as const;

export type QuestionCount = (typeof QUESTION_COUNTS)[number];

export type SessionStatus = "in_progress" | "completed";

export type AnswerFeedback = {
  score: number;
  strengths: string[];
  improvements: string[];
  idealAnswer: string;
};

export type ProfileRow = {
  id: string;
  created_at: string;
};

export type SessionRow = {
  id: string;
  user_id: string;
  role: InterviewRole;
  difficulty: InterviewDifficulty;
  question_count: QuestionCount;
  status: SessionStatus;
  questions: string[];
  overall_score: number | null;
  created_at: string;
  completed_at: string | null;
};

export type AnswerRow = {
  id: string;
  session_id: string;
  user_id: string;
  position: number;
  question: string;
  answer: string;
  score: number;
  feedback: AnswerFeedback;
  created_at: string;
};

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: ProfileRow;
        Insert: {
          id: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      sessions: {
        Row: SessionRow;
        Insert: {
          id?: string;
          user_id: string;
          role: InterviewRole;
          difficulty: InterviewDifficulty;
          question_count: QuestionCount;
          status?: SessionStatus;
          questions?: string[];
          overall_score?: number | null;
          created_at?: string;
          completed_at?: string | null;
        };
        Update: {
          id?: string;
          user_id?: string;
          role?: InterviewRole;
          difficulty?: InterviewDifficulty;
          question_count?: QuestionCount;
          status?: SessionStatus;
          questions?: string[];
          overall_score?: number | null;
          created_at?: string;
          completed_at?: string | null;
        };
        Relationships: [];
      };
      answers: {
        Row: AnswerRow;
        Insert: {
          id?: string;
          session_id: string;
          user_id: string;
          position: number;
          question: string;
          answer: string;
          score: number;
          feedback: AnswerFeedback;
          created_at?: string;
        };
        Update: {
          id?: string;
          session_id?: string;
          user_id?: string;
          position?: number;
          question?: string;
          answer?: string;
          score?: number;
          feedback?: AnswerFeedback;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
