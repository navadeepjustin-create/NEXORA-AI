import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { EnvBanner } from "@/components/common/EnvBanner";
import { SettingsClient } from "@/components/settings/SettingsClient";
import { validateServerEnv } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Settings",
};

async function SettingsContent() {
  if (!validateServerEnv().ok) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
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

  const { count } = await supabase
    .from("sessions")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id);

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight">
          Settings
        </h1>
        <p className="mt-1 text-sm text-[var(--text-muted)]">
          Manage your appearance preferences and personal interview data.
        </p>
      </div>

      <SettingsClient email={user.email ?? "Authenticated user"} sessionCount={count ?? 0} />
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-3xl space-y-6 px-4 py-10 sm:px-6">
          <div className="h-10 w-48 animate-pulse rounded-lg bg-[var(--surface)]" />
          <div className="h-44 animate-pulse rounded-2xl border border-[var(--border)] bg-[var(--surface)]" />
        </div>
      }
    >
      <SettingsContent />
    </Suspense>
  );
}
