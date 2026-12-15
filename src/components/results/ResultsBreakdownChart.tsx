"use client";

import { useSyncExternalStore } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const emptySubscribe = () => () => {};

export interface QuestionScorePoint {
  question: string;
  score: number;
}

export function ResultsBreakdownChart({
  data,
}: {
  data: QuestionScorePoint[];
}) {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  if (data.length === 0) return null;

  return (
    <section className="nexora-card min-w-0 space-y-3 p-5 sm:p-6">
      <div>
        <h2 className="font-display text-base font-bold">
          Question-by-Question Score Breakdown
        </h2>
        <p className="text-xs text-[var(--text-muted)]">
          Visual summary across all answered prompts
        </p>
      </div>

      {!mounted ? (
        <div className="h-[200px] w-full animate-pulse rounded-xl bg-[var(--bg-elevated)]" />
      ) : (
        <div className="h-[200px] w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              margin={{ top: 10, right: 12, left: -18, bottom: 4 }}
            >
              <defs>
                <linearGradient id="nexoraResultsGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--chart-primary)" stopOpacity={0.95} />
                  <stop offset="100%" stopColor="var(--chart-primary)" stopOpacity={0.75} />
                </linearGradient>
              </defs>
              <CartesianGrid
                stroke="var(--border)"
                strokeDasharray="3 3"
                vertical={false}
              />
              <XAxis
                dataKey="question"
                tick={{ fill: "var(--text-muted)", fontSize: 11 }}
                tickLine={false}
                axisLine={{ stroke: "var(--border)" }}
              />
              <YAxis
                domain={[0, 10]}
                ticks={[0, 2, 4, 6, 8, 10]}
                tick={{ fill: "var(--text-muted)", fontSize: 11 }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "var(--tooltip-bg)",
                  borderColor: "var(--tooltip-border)",
                  borderRadius: "0.5rem",
                  color: "var(--text)",
                  fontSize: "12px",
                }}
                formatter={(value) => [`${value ?? 0} / 10`, "Score"]}
              />
              <Bar
                dataKey="score"
                fill="url(#nexoraResultsGrad)"
                radius={[8, 8, 0, 0]}
                maxBarSize={42}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
