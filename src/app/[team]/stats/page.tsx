import { Crown } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { CoffeeBean } from "@/components/brand/coffee-bean";
import { KitShirt } from "@/components/brand/kit-shirt";
import { PeriodFilter } from "@/components/stats/period-filter";
import { parsePeriod, periodArgs, periodParam } from "@/lib/period";
import { getLeaderboard, getMatchList, getSeasons } from "@/lib/public-data";
import { rankBy } from "@/lib/stats";
import { teamKit } from "@/lib/team-kit";
import { getTeamBySlug } from "@/lib/teams";
import { cn } from "@/lib/utils";
import { LeaderboardTabs } from "./leaderboard-tabs";

const yearOf = (iso: string) => Number(new Intl.DateTimeFormat("en", { year: "numeric", timeZone: "Asia/Ho_Chi_Minh" }).format(new Date(iso)));

export async function generateMetadata({ params }: PageProps<"/[team]/stats">): Promise<Metadata> {
  const { team: slug } = await params;
  const [team, t] = await Promise.all([getTeamBySlug(slug), getTranslations("nav")]);
  return { title: team ? `${t("stats")} · ${team.name}` : t("stats") };
}

export default async function StatsPage({ params, searchParams }: PageProps<"/[team]/stats">) {
  const { team: slug } = await params;
  const team = await getTeamBySlug(slug);
  if (!team) notFound();
  const query = await searchParams;
  const period = parsePeriod(query.period);
  const [rows, matches, seasons, t] = await Promise.all([
    getLeaderboard(team.id, periodArgs(period)),
    getMatchList(team.id),
    getSeasons(team.id),
    getTranslations("stats"),
  ]);
  const years = [...new Set(matches.map((m) => yearOf(m.played_at)))].sort((a, b) => b - a);
  const podium = rankBy(rows, "goals").slice(0, 3);
  const kit = teamKit(team.primaryColor, team.secondaryColor);
  const periodQuery = period.kind === "all" ? "" : `?period=${periodParam(period)}`;
  // Podium order on screen: 2nd, 1st, 3rd.
  const order = [podium[1], podium[0], podium[2]];

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="label-caps text-bazan">{team.name}</p>
          <h1 className="font-display text-4xl font-extrabold">{t("title")}</h1>
        </div>
        <PeriodFilter years={years} seasons={seasons.map((s) => ({ id: s.id, name: s.name }))} className="w-full sm:w-auto" />
      </header>

      {podium.length > 0 && (
        <section aria-labelledby="podium" className="space-y-3">
          <h2 id="podium" className="font-display text-2xl font-extrabold">
            {t("podium")}
          </h2>
          <ol className="grid grid-cols-3 items-end gap-2 sm:gap-4">
            {order.map((p, i) => {
              if (!p) return <li key={i} aria-hidden="true" />;
              const place = i === 1 ? 1 : i === 0 ? 2 : 3;
              return (
                <li key={p.playerId} className="flex flex-col items-center gap-2 text-center">
                  <Link href={`/${slug}/players/${p.playerId}${periodQuery}`} className="flex flex-col items-center gap-1">
                    {place === 1 && <Crown className="size-6 fill-daquy text-daquy" aria-hidden="true" />}
                    <KitShirt {...kit} number={p.number} className={place === 1 ? "w-20 sm:w-24" : "w-14 sm:w-20"} />
                    <span className="line-clamp-2 font-semibold">{p.name}</span>
                  </Link>
                  <div
                    className={cn(
                      "flex w-full flex-col items-center justify-start rounded-t-2xl border-2 border-b-0 pt-2",
                      place === 1 ? "h-32 border-espresso bg-daquy text-daquy-foreground sm:h-40" : "border-border bg-card",
                      place === 2 && "h-24 sm:h-28",
                      place === 3 && "h-16 sm:h-20",
                    )}
                  >
                    <span className="font-numeric text-4xl font-extrabold leading-none sm:text-5xl">{p.goals}</span>
                    <span className="flex items-center gap-1 text-xs font-semibold">
                      <CoffeeBean className="size-4" />
                      {t("goalsUnit")}
                    </span>
                    <span className="sr-only">{t("place", { place })}</span>
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      )}

      <LeaderboardTabs rows={rows} teamSlug={slug} periodQuery={periodQuery} />
    </div>
  );
}
