import type { CoachSlug } from "@/lib/coaches/catalog";

export interface StoredChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
}

export interface CoachUsageEntry {
  slug: CoachSlug;
  lastUsedAt: string;
  sessionsCount: number;
}

const RECENT_KEY_PREFIX = "nexora-recent-coaches:";
const CHAT_KEY_PREFIX = "nexora-coach-chat:";
const PROGRESS_KEY_PREFIX = "nexora-coach-progress:";
const EMPTY_RECENT: CoachUsageEntry[] = [];
const EMPTY_MESSAGES: StoredChatMessage[] = [];

const recentSnapshotCache = new Map<
  string,
  { raw: string | null; value: CoachUsageEntry[] }
>();
const messagesSnapshotCache = new Map<
  string,
  { raw: string | null; value: StoredChatMessage[] }
>();

function safeScope(userId?: string): string {
  return userId && userId.trim() ? userId.trim() : "local";
}

export function createChatMessage(
  role: "user" | "assistant",
  content: string
): StoredChatMessage {
  const randomPart =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  return {
    id: `${role}-${randomPart}`,
    role,
    content,
    createdAt: new Date().toISOString(),
  };
}

export function getRecentCoaches(userId?: string): CoachUsageEntry[] {
  if (typeof window === "undefined") return EMPTY_RECENT;
  const key = `${RECENT_KEY_PREFIX}${safeScope(userId)}`;
  try {
    const raw = window.localStorage.getItem(key);
    const cached = recentSnapshotCache.get(key);
    if (cached && cached.raw === raw) {
      return cached.value;
    }
    if (!raw) {
      recentSnapshotCache.set(key, { raw: null, value: EMPTY_RECENT });
      return EMPTY_RECENT;
    }
    const parsed = JSON.parse(raw) as unknown;
    const value = Array.isArray(parsed)
      ? (parsed as CoachUsageEntry[])
      : EMPTY_RECENT;
    recentSnapshotCache.set(key, { raw, value });
    return value;
  } catch {
    return EMPTY_RECENT;
  }
}

export function recordCoachUsage(
  slug: CoachSlug,
  userId?: string
): CoachUsageEntry[] {
  if (typeof window === "undefined") return EMPTY_RECENT;
  const current = getRecentCoaches(userId);
  const existing = current.find((item) => item.slug === slug);
  const nextEntry: CoachUsageEntry = {
    slug,
    lastUsedAt: new Date().toISOString(),
    sessionsCount: (existing?.sessionsCount ?? 0) + 1,
  };
  const updated = [
    nextEntry,
    ...current.filter((item) => item.slug !== slug),
  ].slice(0, 10);

  const key = `${RECENT_KEY_PREFIX}${safeScope(userId)}`;
  try {
    const serialized = JSON.stringify(updated);
    window.localStorage.setItem(key, serialized);
    recentSnapshotCache.set(key, { raw: serialized, value: updated });
    window.dispatchEvent(new Event("nexora-activity-change"));
  } catch {
    // Ignore storage quota errors
  }
  return updated;
}

export function getCoachMessages(
  slug: CoachSlug,
  userId?: string
): StoredChatMessage[] {
  if (typeof window === "undefined") return EMPTY_MESSAGES;
  const key = `${CHAT_KEY_PREFIX}${safeScope(userId)}:${slug}`;
  try {
    const raw = window.localStorage.getItem(key);
    const cached = messagesSnapshotCache.get(key);
    if (cached && cached.raw === raw) {
      return cached.value;
    }
    if (!raw) {
      messagesSnapshotCache.set(key, { raw: null, value: EMPTY_MESSAGES });
      return EMPTY_MESSAGES;
    }
    const parsed = JSON.parse(raw) as unknown;
    const value = Array.isArray(parsed)
      ? (parsed as StoredChatMessage[])
      : EMPTY_MESSAGES;
    messagesSnapshotCache.set(key, { raw, value });
    return value;
  } catch {
    return EMPTY_MESSAGES;
  }
}

export function saveCoachMessages(
  slug: CoachSlug,
  messages: StoredChatMessage[],
  userId?: string
) {
  if (typeof window === "undefined") return;
  const key = `${CHAT_KEY_PREFIX}${safeScope(userId)}:${slug}`;
  try {
    const sliced = messages.slice(-40);
    const serialized = JSON.stringify(sliced);
    window.localStorage.setItem(key, serialized);
    messagesSnapshotCache.set(key, { raw: serialized, value: sliced });
    window.dispatchEvent(new Event("nexora-chat-change"));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearCoachMessages(slug: CoachSlug, userId?: string) {
  if (typeof window === "undefined") return;
  const key = `${CHAT_KEY_PREFIX}${safeScope(userId)}:${slug}`;
  try {
    window.localStorage.removeItem(key);
    messagesSnapshotCache.set(key, { raw: null, value: EMPTY_MESSAGES });
    window.dispatchEvent(new Event("nexora-chat-change"));
  } catch {
    // Ignore storage errors
  }
}

export function getCoachProgress<T>(
  slug: CoachSlug,
  fallback: T,
  userId?: string
): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(
      `${PROGRESS_KEY_PREFIX}${safeScope(userId)}:${slug}`
    );
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveCoachProgress<T>(
  slug: CoachSlug,
  value: T,
  userId?: string
) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      `${PROGRESS_KEY_PREFIX}${safeScope(userId)}:${slug}`,
      JSON.stringify(value)
    );
  } catch {
    // Ignore storage errors
  }
}

export function clearAllUserLocalData(userId?: string) {
  if (typeof window === "undefined") return;
  const scope = safeScope(userId);
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (!k) continue;
      if (
        k.startsWith(`${RECENT_KEY_PREFIX}${scope}`) ||
        k.startsWith(`${CHAT_KEY_PREFIX}${scope}:`) ||
        k.startsWith(`${PROGRESS_KEY_PREFIX}${scope}:`)
      ) {
        keysToRemove.push(k);
      }
    }
    for (const k of keysToRemove) {
      window.localStorage.removeItem(k);
    }
    recentSnapshotCache.clear();
    messagesSnapshotCache.clear();
    window.dispatchEvent(new Event("nexora-activity-change"));
    window.dispatchEvent(new Event("nexora-chat-change"));
  } catch {
    // Ignore storage errors
  }
}
