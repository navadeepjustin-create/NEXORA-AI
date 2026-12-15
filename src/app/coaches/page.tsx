import type { Metadata } from "next";
import { Suspense } from "react";
import { CoachMarketplace } from "@/components/coaches/CoachMarketplace";
import { EnvBanner } from "@/components/common/EnvBanner";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";

export const metadata: Metadata = {
  title: "AI Coach Marketplace",
  description:
    "Explore all 10 specialized NEXORA AI coaches across engineering, culinary, athletics, learning, finance, music, and creativity.",
};

export default function CoachesMarketplacePage() {
  return (
    <WorkspaceShell>
      <div className="space-y-8 px-4 py-8 sm:px-6 lg:px-2">
        <Suspense fallback={null}>
          <EnvBanner />
        </Suspense>

        <div className="space-y-1.5 border-b border-[var(--border)] pb-6">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
            Directory
          </p>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-[var(--text)] sm:text-3xl">
            10 AI Coaches, Tailored Workspaces
          </h1>
          <p className="max-w-2xl text-sm text-[var(--text-muted)]">
            Filter by category or search any discipline to launch a custom AI
            coaching interface backed by Gemini.
          </p>
        </div>

        <CoachMarketplace />
      </div>
    </WorkspaceShell>
  );
}
