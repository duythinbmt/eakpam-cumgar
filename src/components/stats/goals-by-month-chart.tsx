"use client";

import { useFormatter, useTranslations } from "next-intl";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { fillMonths } from "@/lib/stats";

type Point = { month: string; goals: number; matches: number };

// recharts is large and the bars are decorative (the table below has the
// numbers), so it loads only when the chart scrolls near the screen; the
// fixed-height box avoids layout shift.
const GoalsBars = dynamic(() => import("./goals-bars").then((m) => m.GoalsBars), { ssr: false });

/**
 * Goals per month: one series, one hue (bazan), thin bars with 4px rounded
 * tops on the baseline, recessive grid, hover tooltip, plus a table view.
 * The bars are hidden from screen readers; the table carries the data.
 */
export function GoalsByMonthChart({ data }: { data: Point[] }) {
  const t = useTranslations("profile");
  const format = useFormatter();
  const box = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setNear(true);
          io.disconnect();
        }
      },
      { rootMargin: "300px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const points = fillMonths(data).map((p) => ({
    ...p,
    label: format.dateTime(new Date(`${p.month}-15T12:00:00+07:00`), { month: "short", year: "2-digit" }),
  }));

  return (
    <figure className="space-y-2">
      <figcaption className="font-display text-lg font-extrabold">{t("goalsByMonth")}</figcaption>
      <div ref={box} className="h-52 w-full" aria-hidden="true">
        {near && <GoalsBars points={points} tooltip={(goals, matches) => t("tooltip", { goals, matches })} />}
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
