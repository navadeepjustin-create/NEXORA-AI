import type { CoachSlug } from "@/lib/coaches/catalog";
import type { CoachProgressRow, SavedItemRow } from "@/types/database";

export async function saveCoachItemToDb(input: {
  coachSlug: CoachSlug;
  itemType: string;
  title: string;
  content: Record<string, unknown>;
}): Promise<{ item?: SavedItemRow; error?: string }> {
  try {
    const res = await fetch("/api/coaches/saved", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    const data = (await res.json().catch(() => null)) as {
      item?: SavedItemRow;
      error?: string;
    } | null;

    if (!res.ok || !data?.item) {
      return { error: data?.error ?? "Could not save item." };
    }

    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("nexora-saved-items-change", {
          detail: { coachSlug: input.coachSlug },
        })
      );
      window.dispatchEvent(new Event("nexora-activity-change"));
    }

    return { item: data.item };
  } catch {
    return { error: "Network error while saving item." };
  }
}

export async function fetchCoachProgressFromDb<T>(
  coachSlug: CoachSlug,
  progressType: string,
  fallback: T
): Promise<T> {
  try {
    const res = await fetch(
      `/api/coaches/progress?coachSlug=${encodeURIComponent(coachSlug)}`
    );
    if (!res.ok) return fallback;
    const data = (await res.json().catch(() => null)) as {
      progress?: CoachProgressRow[];
    } | null;

    const match = data?.progress?.find(
      (row) => row.progress_type === progressType
    );
    if (!match?.progress_data || typeof match.progress_data !== "object") {
      return fallback;
    }

    const raw = match.progress_data as Record<string, unknown>;
    if ("value" in raw) {
      return (raw.value as T) ?? fallback;
    }
    return (match.progress_data as unknown as T) ?? fallback;
  } catch {
    return fallback;
  }
}

export async function saveCoachProgressToDb<T>(
  coachSlug: CoachSlug,
  progressType: string,
  value: T
): Promise<void> {
  try {
    const progressData =
      value !== null && typeof value === "object" && !Array.isArray(value)
        ? (value as Record<string, unknown>)
        : { value };

    await fetch("/api/coaches/progress", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        coachSlug,
        progressType,
        progressData,
      }),
    });

    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("nexora-activity-change"));
    }
  } catch {
    // Non-blocking DB sync; local cache already updated
  }
}
