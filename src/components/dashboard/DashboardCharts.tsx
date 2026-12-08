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
  RoleAveragePoint,
  ScorePoint,
} from "@/lib/dashboard/analytics";

interface DashboardChartsProps {
  scoreSeries: ScorePoint[];
  roleAverages: RoleAveragePoint[];
}

const emptySubscribe = () => () => {};

export function DashboardCharts({
  scoreSeries,
  roleAverages,
}: DashboardChartsProps) {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  if (scoreSeries.length === 0) {
    return null;
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="coach-card min-w-0 space-y-4 p-4 sm:p-6">
        <div>
          <h2 className="font-display text-base font-bold">Score over time</h2>
          <p className="text-xs text-[var(--text-muted)]">
            Completed session averages (1–10 scale)
          </p>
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
                    backgroundColor: "var(--surface)",
                    borderColor: "var(--border)",
                    borderRadius: "0.75rem",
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
                  stroke="var(--accent)"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: "var(--accent)", strokeWidth: 0 }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      <section className="coach-card min-w-0 space-y-4 p-4 sm:p-6">
        <div>
          <h2 className="font-display text-base font-bold">Average by role</h2>
          <p className="text-xs text-[var(--text-muted)]">
            Compare performance across tracks
          </p>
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
                    backgroundColor: "var(--surface)",
                    borderColor: "var(--border)",
                    borderRadius: "0.75rem",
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
                  fill="var(--accent)"
                  radius={[8, 8, 0, 0]}
                  maxBarSize={44}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>
    </div>
  );
}
