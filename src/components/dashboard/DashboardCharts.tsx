"use client";

import { useSyncExternalStore } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type {
  CoachActivityPoint,
  RoleAveragePoint,
  ScorePoint,
} from "@/lib/dashboard/analytics";

interface DashboardChartsProps {
  scoreSeries: ScorePoint[];
  roleAverages: RoleAveragePoint[];
  coachActivity?: CoachActivityPoint[];
}

const emptySubscribe = () => () => {};

export function DashboardCharts({
  scoreSeries,
  roleAverages,
  coachActivity = [],
}: DashboardChartsProps) {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  if (scoreSeries.length === 0 && coachActivity.length === 0) {
    return null;
  }

  return (
    <div className="space-y-6">
      {scoreSeries.length > 0 && (
        <div className="grid gap-6 lg:grid-cols-2">
      <section className="nexora-card min-w-0 space-y-4 p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold">
              Score over time
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Completed interview averages (1–10 scale)
            </p>
          </div>
          <span className="rounded-md border border-[var(--border)] bg-[var(--surface-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-muted)]">
            Trend
          </span>
        </div>

        {!mounted ? (
          <div className="h-[240px] w-full animate-pulse rounded-xl bg-[var(--bg-elevated)]" />
        ) : (
          <div className="h-[240px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={scoreSeries}
                margin={{ top: 10, right: 12, left: -18, bottom: 4 }}
              >
                <defs>
                  <linearGradient id="nexoraLineGrad" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="var(--chart-primary)" />
                    <stop offset="100%" stopColor="var(--chart-primary)" stopOpacity={0.8} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  stroke="var(--border)"
                  strokeDasharray="3 3"
                  vertical={false}
                />
                <XAxis
                  dataKey="label"
                  tick={{ fill: "var(--text-muted)", fontSize: 11 }}
                  tickLine={false}
                  axisLine={{ stroke: "var(--border)" }}
                  interval="preserveStartEnd"
                  minTickGap={24}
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
                  labelFormatter={(_, items) => {
                    const point = items?.[0]?.payload as ScorePoint | undefined;
                    return point
                      ? `${point.fullDate} · ${point.role} (${point.difficulty})`
                      : "";
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="score"
                  stroke="url(#nexoraLineGrad)"
                  strokeWidth={3}
                  dot={{ r: 3.5, fill: "var(--chart-primary)", stroke: "var(--surface)", strokeWidth: 1.5 }}
                  activeDot={{ r: 5, fill: "var(--chart-primary)" }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      <section className="nexora-card min-w-0 space-y-4 p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold">
              Average by role
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Performance across engineering tracks
            </p>
          </div>
          <span className="rounded-md border border-[var(--border)] bg-[var(--surface-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-muted)]">
            By Track
          </span>
        </div>

        {!mounted ? (
          <div className="h-[240px] w-full animate-pulse rounded-xl bg-[var(--bg-elevated)]" />
        ) : (
          <div className="h-[240px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={roleAverages}
                margin={{ top: 10, right: 12, left: -18, bottom: 4 }}
              >
                <defs>
                  <linearGradient id="nexoraBarGrad" x1="0" y1="0" x2="0" y2="1">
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
                  dataKey="role"
                  tick={{ fill: "var(--text-muted)", fontSize: 11 }}
                  tickLine={false}
                  axisLine={{ stroke: "var(--border)" }}
                  interval={0}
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
                  formatter={(value, _name, item) => {
                    const count = (item?.payload as RoleAveragePoint | undefined)
                      ?.sessions;
                    return [
                      `${value ?? 0} / 10 (${count ?? 0} session${count === 1 ? "" : "s"})`,
                      "Average",
                    ];
                  }}
                />
                <Bar
                  dataKey="averageScore"
                  fill="url(#nexoraBarGrad)"
                  radius={[8, 8, 0, 0]}
                  maxBarSize={44}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>
        </div>
      )}

      {coachActivity.length > 0 && (
        <section className="nexora-card min-w-0 space-y-4 p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold">
                Ecosystem coaching activity
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Sessions, active chats, and saved resources across your coaches
              </p>
            </div>
            <span className="rounded-md border border-[var(--border)] bg-[var(--surface-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-muted)]">
              All Coaches
            </span>
          </div>

          {!mounted ? (
            <div className="h-[220px] w-full animate-pulse rounded-xl bg-[var(--bg-elevated)]" />
          ) : (
            <div className="h-[220px] w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={coachActivity}
                  margin={{ top: 10, right: 12, left: -18, bottom: 4 }}
                >
                  <CartesianGrid
                    stroke="var(--border)"
                    strokeDasharray="3 3"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="coachName"
                    tick={{ fill: "var(--text-muted)", fontSize: 11 }}
                    tickLine={false}
                    axisLine={{ stroke: "var(--border)" }}
                    interval={0}
                  />
                  <YAxis
                    allowDecimals={false}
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
                  />
                  <Bar
                    name="Sessions & chats"
                    dataKey="sessionsOrChats"
                    fill="var(--chart-primary)"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={36}
                  />
                  <Bar
                    name="Saved items"
                    dataKey="savedItems"
                    fill="var(--chart-secondary)"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={36}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
