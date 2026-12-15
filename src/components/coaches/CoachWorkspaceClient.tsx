"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { CoachConversation } from "@/components/coaches/CoachConversation";
import { CoachIcon } from "@/components/coaches/CoachIcon";
import { SavedCoachItemsPanel } from "@/components/coaches/SavedCoachItemsPanel";
import { ChefStudio } from "@/components/coaches/studios/ChefStudio";
import { CodingStudio } from "@/components/coaches/studios/CodingStudio";
import { CreativityStudio } from "@/components/coaches/studios/CreativityStudio";
import { FinanceStudio } from "@/components/coaches/studios/FinanceStudio";
import { FitnessStudio } from "@/components/coaches/studios/FitnessStudio";
import { LanguageStudio } from "@/components/coaches/studios/LanguageStudio";
import { MusicStudio } from "@/components/coaches/studios/MusicStudio";
import { SportsStudio } from "@/components/coaches/studios/SportsStudio";
import { StudyStudio } from "@/components/coaches/studios/StudyStudio";
import { SetupForm } from "@/components/interview/SetupForm";
import type { CoachDefinition } from "@/lib/coaches/catalog";
import { recordCoachUsage } from "@/lib/coaches/history";
import type { RateLimitStatus } from "@/lib/interview/rate-limit";
import type { SessionRow } from "@/types/database";

interface CoachWorkspaceClientProps {
  coach: CoachDefinition;
  userId: string;
  interviewSetupProps?: {
    rateLimit: RateLimitStatus;
    inProgressSessions: Pick<
      SessionRow,
      "id" | "role" | "difficulty" | "question_count" | "created_at"
    >[];
  };
}

export function CoachWorkspaceClient({
  coach,
  userId,
  interviewSetupProps,
}: CoachWorkspaceClientProps) {
  const [workspaceContext, setWorkspaceContext] = useState("");
  const [speechLang, setSpeechLang] = useState("en-US");
  const [mobileTab, setMobileTab] = useState<"studio" | "chat">("studio");

  useEffect(() => {
    recordCoachUsage(coach.slug, userId);
  }, [coach.slug, userId]);

  function renderStudio() {
    switch (coach.slug) {
      case "interview":
        return interviewSetupProps ? (
          <SetupForm
            rateLimit={interviewSetupProps.rateLimit}
            inProgressSessions={interviewSetupProps.inProgressSessions}
          />
        ) : null;
      case "chef":
        return <ChefStudio onContextChange={setWorkspaceContext} />;
      case "sports":
        return (
          <SportsStudio
            userId={userId}
            onContextChange={setWorkspaceContext}
          />
        );
      case "study":
        return (
          <StudyStudio
            userId={userId}
            onContextChange={setWorkspaceContext}
          />
        );
      case "fitness":
        return <FitnessStudio onContextChange={setWorkspaceContext} />;
      case "coding":
        return <CodingStudio onContextChange={setWorkspaceContext} />;
      case "language":
        return (
          <LanguageStudio
            onContextChange={setWorkspaceContext}
            onSpeechLangChange={setSpeechLang}
          />
        );
      case "finance":
        return <FinanceStudio onContextChange={setWorkspaceContext} />;
      case "music":
        return <MusicStudio onContextChange={setWorkspaceContext} />;
      case "creativity":
        return (
          <CreativityStudio
            userId={userId}
            onContextChange={setWorkspaceContext}
          />
        );
    }
  }

  return (
    <div className="space-y-6 px-4 py-8 sm:px-6 lg:px-2">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border)] pb-5">
        <div className="space-y-2">
          <Link
            href="/coaches"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)] transition hover:text-[var(--text)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            All AI Coaches
          </Link>

          <div className="flex items-center gap-3.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--accent)]">
              <CoachIcon slug={coach.slug} className="h-6 w-6" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
                  {coach.name}
                </h1>
                <span className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[11px] font-medium text-[var(--badge-text)]">
                  {coach.category}
                </span>
              </div>
              <p className="mt-0.5 text-sm text-[var(--text-muted)]">
                {coach.description}
              </p>
            </div>
          </div>
        </div>

        <div className="flex rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1 xl:hidden">
          <button
            type="button"
            onClick={() => setMobileTab("studio")}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
              mobileTab === "studio"
                ? "bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)]"
                : "text-[var(--text-muted)]"
            }`}
          >
            Coach Studio
          </button>
          <button
            type="button"
            onClick={() => setMobileTab("chat")}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
              mobileTab === "chat"
                ? "bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)]"
                : "text-[var(--text-muted)]"
            }`}
          >
            AI Chat
          </button>
        </div>
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-12">
        <div
          className={`space-y-6 xl:col-span-7 ${
            mobileTab === "studio" ? "block" : "hidden xl:block"
          }`}
        >
          {renderStudio()}
          {coach.slug !== "interview" && (
            <SavedCoachItemsPanel coachSlug={coach.slug} userId={userId} />
          )}
        </div>

        <div
          className={`xl:sticky xl:top-24 xl:col-span-5 ${
            mobileTab === "chat" ? "block" : "hidden xl:block"
          }`}
        >
          <CoachConversation
            key={coach.slug}
            coach={coach}
            userId={userId}
            workspaceContext={workspaceContext}
            speechLang={speechLang}
          />
        </div>
      </div>
    </div>
  );
}
