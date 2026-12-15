"use client";

import { Sparkles, TrendingUp } from "lucide-react";
import { useState } from "react";
import { SaveCoachItemButton } from "@/components/coaches/SavedCoachItemsPanel";
import { Button } from "@/components/ui/Button";
import { Dropdown } from "@/components/ui/Input";
import type { FinanceStrategyOutput } from "@/lib/coaches/schemas";

export function FinanceStudio({
  onContextChange,
}: {
  onContextChange: (ctx: string) => void;
}) {
  const [focus, setFocus] = useState("Budget Allocation");
  const [monthlyIncome, setMonthlyIncome] = useState(5000);
  const [needsPct, setNeedsPct] = useState(50);
  const [savingsPct, setSavingsPct] = useState(20);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [plan, setPlan] = useState<FinanceStrategyOutput | null>(null);

  const wantsPct = Math.max(0, 100 - needsPct - savingsPct);
  const needsAmount = Math.round((monthlyIncome * needsPct) / 100);
  const savingsAmount = Math.round((monthlyIncome * savingsPct) / 100);
  const wantsAmount = Math.max(0, monthlyIncome - needsAmount - savingsAmount);

  async function generateStrategy() {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/coaches/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          coachSlug: "finance",
          mode: "strategy",
          input: { focus, monthlyIncome, needsPct, savingsPct },
        }),
      });
      const payload = (await res.json().catch(() => null)) as {
        data?: FinanceStrategyOutput;
        error?: string;
      } | null;
      if (!res.ok || !payload?.data) {
        setError(payload?.error ?? "Unable to generate finance strategy.");
        return;
      }
      setPlan(payload.data);
      onContextChange(
        `Finance focus: ${focus}, Income $${monthlyIncome}/mo, Savings ${savingsPct}%`
      );
    } catch {
      setError("Network error while analyzing cashflow.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="nexora-card space-y-5 p-6">
        <h2 className="font-display text-lg font-bold">
          Cashflow &amp; Allocation Simulator
        </h2>

        <div className="space-y-1.5">
          <label
            htmlFor="fin-focus"
            className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]"
          >
            Strategy Focus
          </label>
          <Dropdown
            id="fin-focus"
            value={focus}
            onChange={(e) => setFocus(e.target.value)}
          >
            <option value="Budget Allocation">Budget Allocation (50/30/20)</option>
            <option value="Emergency Fund Runway">Emergency Fund Runway</option>
            <option value="Debt Payoff Strategy">Debt Payoff Strategy</option>
            <option value="Index Investing Basics">Index Investing Basics</option>
          </Dropdown>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <label className="block text-xs text-[var(--text-muted)]">
              Monthly Net: <strong className="text-white">${monthlyIncome}</strong>
            </label>
            <input
              type="range"
              min={1500}
              max={20000}
              step={250}
              value={monthlyIncome}
              onChange={(e) => setMonthlyIncome(Number(e.target.value))}
              className="w-full accent-[var(--accent)]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs text-[var(--text-muted)]">
              Needs: <strong className="text-white">{needsPct}%</strong> (${needsAmount})
            </label>
            <input
              type="range"
              min={20}
              max={80}
              value={needsPct}
              onChange={(e) => {
                const nextNeeds = Number(e.target.value);
                setNeedsPct(nextNeeds);
                if (nextNeeds + savingsPct > 100) {
                  setSavingsPct(Math.max(0, 100 - nextNeeds));
                }
              }}
              className="w-full accent-[var(--accent)]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs text-[var(--text-muted)]">
              Savings: <strong className="text-[var(--text)]">{savingsPct}%</strong> (${savingsAmount})
            </label>
            <input
              type="range"
              min={5}
              max={Math.max(5, 100 - needsPct)}
              value={savingsPct}
              onChange={(e) => setSavingsPct(Number(e.target.value))}
              className="w-full accent-[var(--chart-secondary)]"
            />
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
            <div style={{ width: `${needsPct}%` }} className="bg-[var(--accent)]" />
            <div style={{ width: `${wantsPct}%` }} className="bg-[var(--text-subtle)]" />
            <div style={{ width: `${savingsPct}%` }} className="bg-[var(--chart-secondary)]" />
          </div>
          <div className="flex flex-wrap justify-between gap-2 text-xs text-[var(--text-muted)]">
            <span>Needs: ${needsAmount} ({needsPct}%)</span>
            <span>Wants: ${wantsAmount} ({wantsPct}%)</span>
            <span className="font-medium text-[var(--text)]">
              Savings: ${savingsAmount} ({savingsPct}%)
            </span>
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

        <Button variant="primary" onClick={generateStrategy} loading={loading}>
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          Generate Action Plan
        </Button>
      </div>

      {plan && (
        <div className="nexora-card space-y-4 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
            <h3 className="flex items-center gap-2 font-display text-lg font-bold">
              <TrendingUp className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
              {plan.headline}
            </h3>
            <SaveCoachItemButton
              coachSlug="finance"
              itemType="budget_plan"
              title={plan.headline}
              content={plan}
              label="Save plan"
            />
          </div>
          <div className="space-y-2.5">
            {plan.actionSteps.map((step, idx) => (
              <div
                key={idx}
                className="rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-semibold">{step.title}</span>
                  <span className="rounded-md border border-[var(--badge-border)] bg-[var(--badge-bg)] px-2 py-0.5 text-xs font-medium text-[var(--badge-text)]">
                    {step.impact}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-[var(--text-muted)]">
                  {step.detail}
                </p>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-[var(--text-muted)]">
            {plan.riskNote}
          </p>
        </div>
      )}
    </div>
  );
}
