import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations } from "next-intl/server";
import { MatchCard } from "@/components/match/match-card";
import { EmptyState } from "@/components/states/empty-state";
import { buttonVariants } from "@/components/ui/button";
import { matchResult } from "@/lib/match-result";
import { getMatchList, getSeasons } from "@/lib/public-data";
import { getTeamBySlug } from "@/lib/teams";
import { cn } from "@/lib/utils";
import { MatchFilters } from "./filters";

const PAGE_SIZE = 20;
const TZ = "Asia/Ho_Chi_Minh";

const yearOf = (iso: string) => Number(new Intl.DateTimeFormat("en", { year: "numeric", timeZone: TZ }).format(new Date(iso)));
const monthKey = (iso: string) =>
  new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", timeZone: TZ }).format(new Date(iso)); // "2026-12"

export async function generateMetadata({ params }: PageProps<"/[team]/matches">): Promise<Metadata> {
  const { team: slug } = await params;
  const [team, t] = await Promise.all([getTeamBySlug(slug), getTranslations("nav")]);
  return { title: team ? `${t("matches")} · ${team.name}` : t("matches") };
}

export default async function MatchesPage({ params, searchParams }: PageProps<"/[team]/matches">) {
  const { team: slug } = await params;
  const team = await getTeamBySlug(slug);
  if (!team) notFound();
  const [all, seasons, query, t, format] = await Promise.all([
    getMatchList(team.id),
    getSeasons(team.id),
    searchParams,
    getTranslations("matches"),
    getFormatter(),
  ]);
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const season = one(query.season);
  const year = Number(one(query.year)) || null;
  const type = one(query.type);
  const result = one(query.result);
  const page = Math.max(1, Number(one(query.page)) || 1);

  const filtered = all.filter(
    (m) =>
      (!season || m.season_id === season) &&
      (!year || yearOf(m.played_at) === year) &&
      (!type || m.type === type) &&
      (!result || matchResult(m.type, m.goals_for, m.goals_against) === result),
  );
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const visible = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const years = [...new Set(all.map((m) => yearOf(m.played_at)))].sort((a, b) => b - a);

  const groups = new Map<string, typeof visible>();
  for (const m of visible) {
    const key = monthKey(m.played_at);
    groups.set(key, [...(groups.get(key) ?? []), m]);
  }

  const wins = filtered.filter((m) => matchResult(m.type, m.goals_for, m.goals_against) === "W").length;
  const draws = filtered.filter((m) => matchResult(m.type, m.goals_for, m.goals_against) === "D").length;
  const losses = filtered.filter((m) => matchResult(m.type, m.goals_for, m.goals_against) === "L").length;

  const pageHref = (p: number) => {
    const next = new URLSearchParams();
    for (const [k, v] of Object.entries(query)) if (typeof v === "string" && v && k !== "page") next.set(k, v);
    if (p > 1) next.set("page", String(p));
    return `/${slug}/matches${next.size ? `?${next}` : ""}`;
  };

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <p className="label-caps text-bazan">{team.name}</p>
        <h1 className="font-display text-4xl font-extrabold">{t("title")}</h1>
        <p className="font-numeric text-lg text-ink-soft">
          {t("record", { total: filtered.length, w: wins, d: draws, l: losses })}
        </p>
      </header>

      <MatchFilters years={years} seasons={seasons.map((s) => ({ id: s.id, name: s.name }))} />

      {visible.length === 0 ? (
        <EmptyState message={all.length === 0 ? t("empty") : t("noResults")} />
      ) : (
        <div className="space-y-6">
          {[...groups.entries()].map(([key, matches]) => (
            <section key={key} aria-labelledby={`m-${key}`} className="space-y-2">
              <h2 id={`m-${key}`} className="label-caps sticky top-[4.75rem] z-10 bg-background/95 py-2 text-ink-soft backdrop-blur">
                {format.dateTime(new Date(`${key}-15T12:00:00+07:00`), { month: "long", year: "numeric" })}
              </h2>
              <ul className="grid gap-2">
                {matches.map((m) => (
                  <li key={m.id}>
                    <MatchCard match={m} teamSlug={slug} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      {pages > 1 && (
        <nav aria-label={t("pagination")} className="flex items-center justify-between gap-2">
          <Link
            href={pageHref(current - 1)}
            aria-disabled={current <= 1}
            className={cn(buttonVariants({ variant: "outline" }), current <= 1 && "pointer-events-none opacity-40")}
          >
            <ChevronLeft aria-hidden="true" />
            {t("newer")}
          </Link>
          <span className="font-numeric text-lg">{t("pageOf", { page: current, pages })}</span>
          <Link
            href={pageHref(current + 1)}
            aria-disabled={current >= pages}
            className={cn(buttonVariants({ variant: "outline" }), current >= pages && "pointer-events-none opacity-40")}
          >
            {t("older")}
            <ChevronRight aria-hidden="true" />
          </Link>
        </nav>
      )}
    </div>
  );
}
