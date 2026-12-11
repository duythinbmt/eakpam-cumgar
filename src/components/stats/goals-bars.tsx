"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export type BarPoint = { label: string; goals: number; matches: number };

/** The recharts part of GoalsByMonthChart, loaded on the client only. */
export function GoalsBars({ points, tooltip }: { points: BarPoint[]; tooltip: (goals: number, matches: number) => string }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={points} accessibilityLayer={false} margin={{ top: 8, right: 4, bottom: 0, left: -24 }} barCategoryGap="30%">
        <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="0" />
        <XAxis dataKey="label" tickLine={false} axisLine={{ stroke: "var(--border)" }} tick={{ fill: "var(--ink-soft)", fontSize: 12 }} interval="preserveStartEnd" />
        <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: "var(--ink-soft)", fontSize: 12 }} width={40} />
        <Tooltip
          cursor={{ fill: "var(--muted)" }}
          contentStyle={{ background: "var(--popover)", border: "2px solid var(--border)", borderRadius: 12, color: "var(--popover-foreground)" }}
          labelStyle={{ fontWeight: 700 }}
          formatter={(value, _name, item) => [tooltip(Number(value), (item.payload as BarPoint).matches), ""]}
          separator=""
        />
        <Bar dataKey="goals" fill="var(--bazan)" radius={[4, 4, 0, 0]} maxBarSize={22} isAnimationActive={false} />
      </BarChart>
    </ResponsiveContainer>
  );
}
