"use client";

import { useFormatter, useTranslations } from "next-intl";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { fillMonths } from "@/lib/stats";

type Point = { month: string; goals: number; matches: number };

/**
 * Goals per month: one series, one hue (bazan), thin bars with 4px rounded
 * tops on the baseline, recessive grid, hover tooltip, plus a table view.
 */
export function GoalsByMonthChart({ data }: { data: Point[] }) {
  const t = useTranslations("profile");
  const format = useFormatter();
  const points = fillMonths(data).map((p) => ({
    ...p,
    label: format.dateTime(new Date(`${p.month}-15T12:00:00+07:00`), { month: "short", year: "2-digit" }),
  }));

  return (
    <figure className="space-y-2">
      <figcaption className="font-display text-lg font-extrabold">{t("goalsByMonth")}</figcaption>
      <div className="h-52 w-full" aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={points} margin={{ top: 8, right: 4, bottom: 0, left: -24 }} barCategoryGap="30%">
            <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="0" />
            <XAxis dataKey="label" tickLine={false} axisLine={{ stroke: "var(--border)" }} tick={{ fill: "var(--ink-soft)", fontSize: 11 }} interval="preserveStartEnd" />
            <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: "var(--ink-soft)", fontSize: 11 }} width={40} />
            <Tooltip
              cursor={{ fill: "var(--muted)" }}
              contentStyle={{ background: "var(--popover)", border: "2px solid var(--border)", borderRadius: 12, color: "var(--popover-foreground)" }}
              labelStyle={{ fontWeight: 700 }}
              formatter={(value, _name, item) => [t("tooltip", { goals: Number(value), matches: (item.payload as Point).matches }), ""]}
              separator=""
            />
            <Bar dataKey="goals" fill="var(--bazan)" radius={[4, 4, 0, 0]} maxBarSize={22} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <details className="text-sm">
        <summary className="cursor-pointer font-semibold text-ink-soft">{t("showTable")}</summary>
        <table className="mt-2 w-full text-left">
          <caption className="sr-only">{t("goalsByMonth")}</caption>
          <thead>
            <tr className="border-b-2 border-border">
              <th scope="col" className="py-1 font-semibold">{t("month")}</th>
              <th scope="col" className="py-1 text-right font-semibold">{t("matches")}</th>
              <th scope="col" className="py-1 text-right font-semibold">{t("goals")}</th>
            </tr>
          </thead>
          <tbody className="font-numeric">
            {points.map((p) => (
              <tr key={p.month} className="border-b border-dashed border-border">
                <td className="py-1">{p.label}</td>
                <td className="py-1 text-right">{p.matches}</td>
                <td className="py-1 text-right">{p.goals}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
