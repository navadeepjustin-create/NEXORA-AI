import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { EnvBanner } from "@/components/common/EnvBanner";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { SettingsClient } from "@/components/settings/SettingsClient";
import { Skeleton } from "@/components/ui/States";
import { validateServerEnv } from "@/lib/env";
import { isGoogleAuthConfigured } from "@/lib/supabase/auth-config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Settings",
};

async function SettingsContent() {
  if (!validateServerEnv().ok) {
    return (
      <div className="px-4 py-10 sm:px-6">
        <EnvBanner />
      </div>
    );
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/settings");
  }

  const [
    { count: sessionCount },
    { data: profile },
    { data: prefs },
    { data: conversations },
    { count: savedCount },
    googleEnabled,
  ] = await Promise.all([
    supabase
      .from("sessions")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id),
    supabase
      .from("profiles")
      .select("display_name")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("user_preferences")
      .select("theme, language, preferences")
      .eq("user_id", user.id)
      .maybeSingle(),
    supabase
      .from("coach_conversations")
      .select("id, coach_type, title, updated_at, archived")
      .eq("user_id", user.id)
      .eq("archived", false)
      .order("updated_at", { ascending: false })
      .limit(15),
    supabase
      .from("saved_items")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id),
    isGoogleAuthConfigured(),
  ]);

  const rawTheme = prefs?.theme;
  const initialTheme =
    rawTheme === "light" || rawTheme === "dark" || rawTheme === "system"
      ? rawTheme
      : "system";

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6 lg:px-2">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
          Account &amp; Privacy
        </p>
        <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight">
          Settings
        </h1>
        <p className="mt-1 text-sm text-[var(--text-muted)]">
          Manage your profile, coaching preferences, conversation history,
          theme, and personal data.
        </p>
      </div>

      <SettingsClient
        email={user.email ?? "Authenticated user"}
        userId={user.id}
        initialDisplayName={profile?.display_name ?? ""}
        initialTheme={initialTheme}
        initialLanguage={prefs?.language ?? "en"}
        initialPreferences={
          (prefs?.preferences as Record<string, unknown> | undefined) ?? {}
        }
        initialConversations={conversations ?? []}
        sessionCount={sessionCount ?? 0}
        savedItemCount={savedCount ?? 0}
        googleEnabled={googleEnabled}
      />
    </div>
  );
}

export default function SettingsPage() {
  return (
    <WorkspaceShell>
      <Suspense
        fallback={
          <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
            <Skeleton className="h-12 w-48" />
            <Skeleton className="h-44" />
            <Skeleton className="h-44" />
          </div>
        }
      >
        <SettingsContent />
      </Suspense>
    </WorkspaceShell>
  );
}
