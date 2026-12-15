import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

export async function deleteAllUserOwnedData(
  supabase: SupabaseClient<Database>,
  userId: string
): Promise<void> {
  // Ordered child-to-parent deletion preserving auth.users & profiles account
  const tables: Array<
    | "answers"
    | "sessions"
    | "coach_messages"
    | "coach_conversations"
    | "coach_progress"
    | "saved_items"
    | "usage_events"
  > = [
    "answers",
    "sessions",
    "coach_messages",
    "coach_conversations",
    "coach_progress",
    "saved_items",
    "usage_events",
  ];

  for (const table of tables) {
    const { error } = await supabase
      .from(table)
      .delete()
      .eq("user_id", userId);
    if (error) {
      throw new Error(`Failed to delete ${table}: ${error.message}`);
    }
  }
}
