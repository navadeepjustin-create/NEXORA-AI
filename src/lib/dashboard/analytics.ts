import { getCoachBySlug, type CoachSlug } from "@/lib/coaches/catalog";
import type {
  CoachConversationRow,
  InterviewRole,
  SavedItemRow,
  SessionRow,
} from "@/types/database";

export interface ScorePoint {
  id: string;
  label: string;
  fullDate: string;
  score: number;
  role: InterviewRole;
  difficulty: string;
}

export interface RoleAveragePoint {
  role: InterviewRole;
  averageScore: number;
  sessions: number;
}

export interface DashboardSummary {
  totalCompleted: number;
  inProgressCount: number;
  averageScore: number | null;
  bestScore: number | null;
}

function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

function formatFullDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function buildScoreOverTimeSeries(
  sessions: Pick<
    SessionRow,
    "id" | "role" | "difficulty" | "status" | "overall_score" | "completed_at" | "created_at"
  >[]
): ScorePoint[] {
  return sessions
    .filter(
      (s) =>
        s.status === "completed" &&
        s.overall_score !== null &&
        Number.isFinite(Number(s.overall_score))
    )
    .slice()
    .sort((a, b) => {
      const aTime = new Date(a.completed_at ?? a.created_at).getTime();
      const bTime = new Date(b.completed_at ?? b.created_at).getTime();
      return aTime - bTime;
    })
    .map((s) => {
      const dateStr = s.completed_at ?? s.created_at;
      return {
        id: s.id,
        label: formatShortDate(dateStr),
        fullDate: formatFullDate(dateStr),
        score: Math.round(Number(s.overall_score) * 10) / 10,
        role: s.role,
        difficulty: s.difficulty,
      };
    });
}

export function buildAverageByRoleSeries(
  sessions: Pick<SessionRow, "role" | "status" | "overall_score">[]
): RoleAveragePoint[] {
  const buckets = new Map<InterviewRole, { sum: number; count: number }>();

  for (const s of sessions) {
    if (s.status !== "completed" || s.overall_score === null) continue;
    const numeric = Number(s.overall_score);
    if (!Number.isFinite(numeric)) continue;

    const current = buckets.get(s.role) ?? { sum: 0, count: 0 };
    current.sum += numeric;
    current.count += 1;
    buckets.set(s.role, current);
  }

  return Array.from(buckets.entries())
    .map(([role, stats]) => ({
      role,
      averageScore: Math.round((stats.sum / stats.count) * 10) / 10,
      sessions: stats.count,
    }))
    .sort((a, b) => b.averageScore - a.averageScore);
}

export function computeDashboardSummary(
  sessions: Pick<SessionRow, "status" | "overall_score">[]
): DashboardSummary {
  const completedScores = sessions
    .filter((s) => s.status === "completed" && s.overall_score !== null)
    .map((s) => Number(s.overall_score))
    .filter(Number.isFinite);

  const inProgressCount = sessions.filter(
    (s) => s.status === "in_progress"
  ).length;

  if (completedScores.length === 0) {
    return {
      totalCompleted: 0,
      inProgressCount,
      averageScore: null,
      bestScore: null,
    };
  }

  const total = completedScores.reduce((sum, val) => sum + val, 0);
  const averageScore = Math.round((total / completedScores.length) * 10) / 10;
  const bestScore = Math.round(Math.max(...completedScores) * 10) / 10;

  return {
    totalCompleted: completedScores.length,
    inProgressCount,
    averageScore,
    bestScore,
  };
}

export interface CoachActivityPoint {
  coachType: CoachSlug;
  coachName: string;
  sessionsOrChats: number;
  savedItems: number;
}

export interface DbRecentCoachEntry {
  slug: CoachSlug;
  lastUsedAt: string;
  sessionsCount: number;
}

export function buildCoachActivitySeries(
  sessions: Pick<SessionRow, "id">[],
  conversations: Pick<CoachConversationRow, "coach_type">[],
  savedItems: Pick<SavedItemRow, "coach_type">[]
): CoachActivityPoint[] {
  const buckets = new Map<
    CoachSlug,
    { sessionsOrChats: number; savedItems: number }
  >();

  const ensureBucket = (slug: CoachSlug) => {
    const existing = buckets.get(slug) ?? { sessionsOrChats: 0, savedItems: 0 };
    buckets.set(slug, existing);
    return existing;
  };

  if (sessions.length > 0) {
    ensureBucket("interview").sessionsOrChats += sessions.length;
  }

  for (const conv of conversations) {
    ensureBucket(conv.coach_type).sessionsOrChats += 1;
  }

  for (const item of savedItems) {
    ensureBucket(item.coach_type).savedItems += 1;
  }

  return Array.from(buckets.entries())
    .map(([slug, counts]) => {
      const def = getCoachBySlug(slug);
      return {
        coachType: slug,
        coachName: def ? def.name.replace(/\s+Coach$/, "") : slug,
        sessionsOrChats: counts.sessionsOrChats,
        savedItems: counts.savedItems,
      };
    })
    .sort(
      (a, b) =>
        b.sessionsOrChats +
        b.savedItems -
        (a.sessionsOrChats + a.savedItems)
    );
}

export function buildRecentCoachesFromDb(
  sessions: Pick<SessionRow, "created_at">[],
  conversations: Pick<CoachConversationRow, "coach_type" | "updated_at">[],
  savedItems: Pick<SavedItemRow, "coach_type" | "created_at">[]
): DbRecentCoachEntry[] {
  const map = new Map<CoachSlug, DbRecentCoachEntry>();

  const touch = (slug: CoachSlug, timestamp: string) => {
    const prev = map.get(slug);
    if (!prev) {
      map.set(slug, { slug, lastUsedAt: timestamp, sessionsCount: 1 });
      return;
    }
    const prevTime = new Date(prev.lastUsedAt).getTime();
    const nextTime = new Date(timestamp).getTime();
    map.set(slug, {
      slug,
      lastUsedAt: nextTime > prevTime ? timestamp : prev.lastUsedAt,
      sessionsCount: prev.sessionsCount + 1,
    });
  };

  for (const s of sessions) {
    touch("interview", s.created_at);
  }
  for (const c of conversations) {
    touch(c.coach_type, c.updated_at);
  }
  for (const item of savedItems) {
    touch(item.coach_type, item.created_at);
  }

  return Array.from(map.values()).sort(
    (a, b) =>
      new Date(b.lastUsedAt).getTime() - new Date(a.lastUsedAt).getTime()
  );
}
