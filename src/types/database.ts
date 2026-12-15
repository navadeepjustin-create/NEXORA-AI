import type { CoachSlug } from "@/lib/coaches/catalog";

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

export type ThemePreference = "system" | "dark" | "light";

export type AnswerFeedback = {
  score: number;
  strengths: string[];
  improvements: string[];
  idealAnswer: string;
};

export type ProfileRow = {
  id: string;
  display_name: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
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

export type CoachConversationRow = {
  id: string;
  user_id: string;
  coach_type: CoachSlug;
  title: string;
  created_at: string;
  updated_at: string;
  archived: boolean;
};

export type CoachMessageRow = {
  id: string;
  conversation_id: string;
  user_id: string;
  role: "user" | "assistant";
  content: string;
  metadata: Record<string, unknown>;
  created_at: string;
};

export type CoachProgressRow = {
  id: string;
  user_id: string;
  coach_type: CoachSlug;
  progress_type: string;
  progress_data: Record<string, unknown>;
  created_at: string;
  updated_at: string;
};

export type UserPreferencesRow = {
  id: string;
  user_id: string;
  theme: ThemePreference;
  language: string;
  preferences: Record<string, unknown>;
  created_at: string;
  updated_at: string;
};

export type UsageEventRow = {
  id: string;
  user_id: string;
  endpoint: string;
  created_at: string;
};

export type SavedItemRow = {
  id: string;
  user_id: string;
  coach_type: CoachSlug;
  item_type: string;
  title: string;
  content: Record<string, unknown>;
  created_at: string;
  updated_at: string;
};

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: ProfileRow;
        Insert: {
          id: string;
          display_name?: string | null;
          avatar_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          display_name?: string | null;
          avatar_url?: string | null;
          created_at?: string;
          updated_at?: string;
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
      coach_conversations: {
        Row: CoachConversationRow;
        Insert: {
          id?: string;
          user_id: string;
          coach_type: CoachSlug;
          title?: string;
          created_at?: string;
          updated_at?: string;
          archived?: boolean;
        };
        Update: {
          id?: string;
          user_id?: string;
          coach_type?: CoachSlug;
          title?: string;
          created_at?: string;
          updated_at?: string;
          archived?: boolean;
        };
        Relationships: [];
      };
      coach_messages: {
        Row: CoachMessageRow;
        Insert: {
          id?: string;
          conversation_id: string;
          user_id: string;
          role: "user" | "assistant";
          content: string;
          metadata?: Record<string, unknown>;
          created_at?: string;
        };
        Update: {
          id?: string;
          conversation_id?: string;
          user_id?: string;
          role?: "user" | "assistant";
          content?: string;
          metadata?: Record<string, unknown>;
          created_at?: string;
        };
        Relationships: [];
      };
      coach_progress: {
        Row: CoachProgressRow;
        Insert: {
          id?: string;
          user_id: string;
          coach_type: CoachSlug;
          progress_type: string;
          progress_data?: Record<string, unknown>;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          coach_type?: CoachSlug;
          progress_type?: string;
          progress_data?: Record<string, unknown>;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      user_preferences: {
        Row: UserPreferencesRow;
        Insert: {
          id?: string;
          user_id: string;
          theme?: ThemePreference;
          language?: string;
          preferences?: Record<string, unknown>;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          theme?: ThemePreference;
          language?: string;
          preferences?: Record<string, unknown>;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      usage_events: {
        Row: UsageEventRow;
        Insert: {
          id?: string;
          user_id: string;
          endpoint: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          endpoint?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      saved_items: {
        Row: SavedItemRow;
        Insert: {
          id?: string;
          user_id: string;
          coach_type: CoachSlug;
          item_type: string;
          title: string;
          content?: Record<string, unknown>;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          coach_type?: CoachSlug;
          item_type?: string;
          title?: string;
          content?: Record<string, unknown>;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      consume_usage_quota: {
        Args: {
          p_endpoint: string;
          p_window_seconds: number;
          p_limit: number;
        };
        Returns: {
          allowed: boolean;
          used: number;
          remaining: number;
        }[];
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
