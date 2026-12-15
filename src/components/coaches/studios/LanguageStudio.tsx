"use client";

import { Languages, Sparkles } from "lucide-react";
import { useState } from "react";
import { SaveCoachItemButton } from "@/components/coaches/SavedCoachItemsPanel";
import { Button } from "@/components/ui/Button";
import { Dropdown } from "@/components/ui/Input";
import type { LanguageStudioOutput } from "@/lib/coaches/schemas";

const LOCALE_MAP: Record<string, string> = {
  Spanish: "es-ES",
  French: "fr-FR",
  Japanese: "ja-JP",
  German: "de-DE",
  Mandarin: "zh-CN",
  Italian: "it-IT",
};

export function LanguageStudio({
  onContextChange,
  onSpeechLangChange,
}: {
  onContextChange: (ctx: string) => void;
  onSpeechLangChange: (lang: string) => void;
}) {
  const [language, setLanguage] = useState("Spanish");
  const [level, setLevel] = useState("A2");
  const [scenario, setScenario] = useState("Ordering Coffee & Small Talk");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [studio, setStudio] = useState<LanguageStudioOutput | null>(null);

  async function generateScenario() {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/coaches/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          coachSlug: "language",
          mode: "scenario",
          input: { language, level, scenario },
        }),
      });
      const payload = (await res.json().catch(() => null)) as {
        data?: LanguageStudioOutput;
        error?: string;
      } | null;
      if (!res.ok || !payload?.data) {
        setError(payload?.error ?? "Unable to generate language pack.");
        return;
      }
      setStudio(payload.data);
      onContextChange(`Language: ${language} (${level}), Scenario: ${scenario}`);
    } catch {
      setError("Network error while creating dialogue pack.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="nexora-card space-y-5 p-6">
        <h2 className="font-display text-lg font-bold">
          Dialogue &amp; Phrase Studio
        </h2>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <label
              htmlFor="lang-target"
              className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]"
            >
              Language
            </label>
            <Dropdown
              id="lang-target"
              value={language}
              onChange={(e) => {
                const next = e.target.value;
                setLanguage(next);
                onSpeechLangChange(LOCALE_MAP[next] ?? "en-US");
              }}
            >
              {Object.keys(LOCALE_MAP).map((lang) => (
                <option key={lang} value={lang}>
                  {lang}
                </option>
              ))}
            </Dropdown>
          </div>
          <div className="space-y-1.5">
            <label
              htmlFor="lang-level"
              className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]"
            >
              Level
            </label>
            <Dropdown
              id="lang-level"
              value={level}
              onChange={(e) => setLevel(e.target.value)}
            >
              <option value="A1">A1 (Starter)</option>
              <option value="A2">A2 (Elementary)</option>
              <option value="B1">B1 (Intermediate)</option>
              <option value="B2">B2 (Upper Intermediate)</option>
              <option value="C1">C1 (Advanced)</option>
            </Dropdown>
          </div>
          <div className="space-y-1.5">
            <label
              htmlFor="lang-scenario"
              className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]"
            >
              Scenario
            </label>
            <Dropdown
              id="lang-scenario"
              value={scenario}
              onChange={(e) => setScenario(e.target.value)}
            >
              <option value="Ordering Coffee & Small Talk">Coffee &amp; Small Talk</option>
              <option value="Technical Job Interview">Job Interview</option>
              <option value="Airport & Hotel Check-in">Travel &amp; Transit</option>
              <option value="Team Standup Meeting">Team Meeting</option>
            </Dropdown>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-[var(--danger)]/40 bg-[var(--danger-soft)] p-3 text-sm"
          >
            {error}
          </div>
        )}

        <Button variant="primary" onClick={generateScenario} loading={loading}>
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          Generate Phrase Pack
        </Button>
      </div>

      {studio && (
        <div className="nexora-card space-y-4 p-6">
          <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[var(--border)] pb-3">
            <div>
              <h3 className="flex items-center gap-2 font-display text-lg font-bold">
                <Languages className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                {studio.scenarioTitle}
              </h3>
              <p className="mt-1 text-xs text-[var(--accent)]">
                Grammar focus: {studio.grammarFocus}
              </p>
            </div>
            <SaveCoachItemButton
              coachSlug="language"
              itemType="phrase_pack"
              title={`${language} (${level}): ${studio.scenarioTitle}`}
              content={studio}
              label="Save pack"
            />
          </div>

          <div className="space-y-3">
            {studio.phrases.map((phrase, idx) => (
              <div
                key={idx}
                className="rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] p-4"
              >
                <p className="text-base font-semibold text-[var(--text)]">
                  {phrase.target}
                </p>
                <p className="mt-0.5 font-mono text-xs text-[var(--text-muted)]">
                  /{phrase.phonetic}/
                </p>
                <p className="mt-1.5 text-sm text-[var(--text)]">
                  {phrase.translation}
                </p>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  {phrase.usageTip}
                </p>
              </div>
            ))}
          </div>

          <div className="rounded-lg border border-[var(--badge-border)] bg-[var(--badge-bg)] p-3.5 text-xs">
            <strong className="text-[var(--badge-text)]">Cultural Note:</strong>{" "}
            {studio.culturalNote}
          </div>
        </div>
      )}
    </div>
  );
}
