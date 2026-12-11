"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { EmptyState } from "@/components/states/empty-state";
import type { LeaderboardEntry } from "@/lib/public-data";
import { decidedMatches, EFFICIENCY_MIN_MATCHES, places, type RankTab, rankBy, WIN_RATE_MIN_MATCHES, winRatePct } from "@/lib/stats";
import { cn } from "@/lib/utils";

const TABS: RankTab[] = ["goals", "appearances", "attendance", "efficiency", "winRate", "mvp"];

const valueOf: Record<RankTab, (r: LeaderboardEntry) => number> = {
  goals: (r) => r.goals,
  appearances: (r) => r.matchesPlayed,
  attendance: (r) => r.attendancePct,
  efficiency: (r) => r.goalsPerMatch,
  winRate: (r) => winRatePct(r),
  mvp: (r) => r.mvpCount,
};

export function LeaderboardTabs({ rows, teamSlug, periodQuery }: { rows: LeaderboardEntry[]; teamSlug: string; periodQuery: string }) {
  const t = useTranslations("stats");
  const [tab, setTab] = useState<RankTab>("goals");
  const ranked = rankBy(rows, tab);
  const rank = places(ranked, valueOf[tab]);
  const show = (r: LeaderboardEntry) =>
    tab === "attendance" || tab === "winRate"
      ? `${valueOf[tab](r)}%`
      : tab === "efficiency"
        ? r.goalsPerMatch.toFixed(2)
        : String(valueOf[tab](r));
  const href = (id: string) => `/${teamSlug}/players/${id}${periodQuery}`;

  return (
    <section aria-labelledby="leaderboard" className="space-y-4">
      <h2 id="leaderboard" className="sr-only">
        {t("leaderboard")}
      </h2>
      <div role="tablist" aria-label={t("leaderboard")} className="flex gap-2 overflow-x-auto pb-1">
        {TABS.map((k) => (
          <button
            key={k}
            role="tab"
            type="button"
            aria-selected={tab === k}
            aria-controls="leaderboard-panel"
            onClick={(e) => {
              setTab(k);
              e.currentTarget.scrollIntoView({ inline: "nearest", block: "nearest", behavior: "smooth" });
            }}
            className={cn(
              "inline-flex h-11 shrink-0 items-center rounded-full border-2 px-4 text-sm font-semibold",
              tab === k ? "border-espresso bg-espresso text-cream dark:border-cream dark:bg-cream dark:text-espresso" : "border-border bg-card",
            )}
          >
            {t(`tabs.${k}`)}
          </button>
        ))}
      </div>
      {tab === "efficiency" && <p className="text-sm text-ink-soft">{t("efficiencyHint", { min: EFFICIENCY_MIN_MATCHES })}</p>}
      {tab === "winRate" && <p className="text-sm text-ink-soft">{t("winRateHint", { min: WIN_RATE_MIN_MATCHES })}</p>}

      <div id="leaderboard-panel" role="tabpanel">
        {ranked.length === 0 ? (
          <EmptyState pose="sleeping" message={t("empty")} />
        ) : (
          <>
            {/* Mobile: cards */}
            <ol className="grid gap-2 md:hidden">
              {ranked.map((r, i) => (
                <li key={r.playerId}>
                  <Link href={href(r.playerId)} className="flex items-center gap-3 rounded-2xl border-2 border-border bg-card p-3">
                    <span className={cn("w-8 text-center font-numeric text-2xl font-extrabold", rank[i] === 1 ? "text-daquy" : "text-ink-soft")}>{rank[i]}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">
                        {r.number !== null && <span className="mr-1 font-numeric text-ink-soft">#{r.number}</span>}
                        {r.name}
                      </span>
                      <span className="block text-xs text-ink-soft">
                        {tab === "winRate"
                          ? t("winRateMeta", { w: r.wins, d: r.draws, l: r.losses, n: decidedMatches(r) })
                          : t("cardMeta", { matches: r.matchesPlayed, goals: r.goals, att: r.attendancePct })}
                      </span>
                    </span>
                    <span className="font-numeric text-3xl font-extrabold">{show(r)}</span>
                  </Link>
                </li>
              ))}
            </ol>
            {/* Desktop: table */}
            <div className="hidden overflow-hidden rounded-2xl border-2 border-border md:block">
              <table className="w-full text-left">
                <caption className="sr-only">{t(`tabs.${tab}`)}</caption>
                <thead className="bg-muted text-sm">
                  <tr>
                    <th scope="col" className="w-12 p-3 font-semibold">#</th>
                    <th scope="col" className="p-3 font-semibold">{t("col.player")}</th>
                    <th scope="col" className={cn("p-3 text-right font-semibold", tab === "appearances" && "text-bazan")}>{t("col.matches")}</th>
                    <th scope="col" className={cn("p-3 text-right font-semibold", tab === "goals" && "text-bazan")}>{t("col.goals")}</th>
                    <th scope="col" className={cn("p-3 text-right font-semibold", tab === "efficiency" && "text-bazan")}>{t("col.perMatch")}</th>
                    <th scope="col" className={cn("p-3 text-right font-semibold", tab === "attendance" && "text-bazan")}>{t("col.attendance")}</th>
                    <th scope="col" className={cn("p-3 text-right font-semibold", tab === "winRate" && "text-bazan")}>{t("col.winRate")}</th>
                    <th scope="col" className={cn("p-3 text-right font-semibold", tab === "mvp" && "text-bazan")}>{t("col.mvp")}</th>
                    <th scope="col" className="p-3 text-right font-semibold">{t("col.wdl")}</th>
                  </tr>
                </thead>
                <tbody className="font-numeric text-lg">
                  {ranked.map((r, i) => (
                    <tr key={r.playerId} className="border-t border-dashed border-border bg-card hover:bg-accent">
                      <td className={cn("p-3 font-extrabold", rank[i] === 1 ? "text-daquy" : "text-ink-soft")}>{rank[i]}</td>
                      <td className="p-3 font-sans text-base">
                        <Link href={href(r.playerId)} className="font-semibold underline-offset-4 hover:underline">
                          {r.number !== null && <span className="mr-1.5 font-numeric text-ink-soft">#{r.number}</span>}
                          {r.name}
                        </Link>
                      </td>
                      <td className="p-3 text-right">{r.matchesPlayed}</td>
                      <td className="p-3 text-right font-bold">{r.goals}</td>
                      <td className="p-3 text-right">{r.goalsPerMatch.toFixed(2)}</td>
                      <td className="p-3 text-right">{r.attendancePct}%</td>
                      <td className="p-3 text-right" title={t("winRateMeta", { w: r.wins, d: r.draws, l: r.losses, n: decidedMatches(r) })}>
                        {decidedMatches(r) ? `${winRatePct(r)}%` : "–"}
                      </td>
                      <td className="p-3 text-right">{r.mvpCount}</td>
                      <td className="p-3 text-right text-base text-ink-soft">
                        {r.wins}-{r.draws}-{r.losses}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
