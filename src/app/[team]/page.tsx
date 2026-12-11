import { CalendarDays, Megaphone, Trophy, Users } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations } from "next-intl/server";
import { CoffeeBean } from "@/components/brand/coffee-bean";
import { ElephantMascot } from "@/components/brand/elephant-mascot";
import { ThoCamBand } from "@/components/brand/tho-cam-band";
import { TeamCrest } from "@/components/layout/team-crest";
import { EmptyState } from "@/components/states/empty-state";
import { matchResult } from "@/lib/match-result";
import { formatVnd } from "@/lib/money";
import { getBilling, getLastMatch, getLeaderboard, getPinnedAnnouncements, getSeasons, getSquad, getTeamToday } from "@/lib/public-data";
import { rankBy } from "@/lib/stats";
import { cn } from "@/lib/utils";
import { getTeamBySlug } from "@/lib/teams";

/** Club Hub. */
export default async function TeamPage({ params }: PageProps<"/[team]">) {
  const { team: slug } = await params;
  const team = await getTeamBySlug(slug);
  if (!team) notFound();

  const [squad, announcements, lastMatch, billing, seasons, today, t, format] = await Promise.all([
    getSquad(team.id),
    getPinnedAnnouncements(team.id),
    getLastMatch(team.id),
    getBilling(team.id),
    getSeasons(team.id),
    getTeamToday(),
    getTranslations(),
    getFormatter(),
  ]);
  const activeCount = squad.filter((p) => p.status !== "left").length;
  // Top scorers of the current season (all time if no season covers today).
  const season = seasons.find((s) => today >= s.starts_on && (!s.ends_on || today <= s.ends_on));
  const board = await getLeaderboard(team.id, season ? { p_season: season.id } : {});
  const topScorers = rankBy(board, "goals").slice(0, 3);

  return (
    <div className="space-y-8">
      {/* Hero: matchday programme cover */}
      <section className="relative overflow-hidden rounded-3xl bg-espresso bg-burlap text-cream">
        <div className="flex flex-col gap-5 px-6 py-8 sm:flex-row sm:items-center sm:px-10 sm:py-12">
          <TeamCrest
            name={team.name}
            logoUrl={team.logoUrl}
            primary={team.primaryColor}
            secondary={team.secondaryColor}
            className="size-24 h-24 shrink-0 sm:size-32 sm:h-32"
          />
          <div className="min-w-0">
            <p className="label-caps text-crema">{t("brand.tagline")}</p>
            <h1 className="mt-2 font-display text-4xl font-extrabold leading-none sm:text-6xl">{team.name}</h1>
            {team.motto && <p className="mt-3 max-w-xl text-lg text-crema">“{team.motto}”</p>}
          </div>
        </div>
        <ThoCamBand className="text-cream" />
        <dl className="grid grid-cols-3 divide-x divide-cream/20">
          <div className="px-4 py-4 sm:px-10">
            <dt className="label-caps text-crema">{t("hub.squad")}</dt>
            <dd className="font-numeric text-4xl font-extrabold">{activeCount}</dd>
          </div>
          <div className="px-4 py-4 sm:px-10">
            <dt className="label-caps text-crema">{t("hub.topGoals")}</dt>
            <dd className="font-numeric text-4xl font-extrabold text-daquy">{topScorers[0]?.goals ?? 0}</dd>
          </div>
          <div className="px-4 py-4 sm:px-10">
            <dt className="label-caps text-crema">{t("hub.outstanding")}</dt>
            <dd>
              <Link href={`/${team.slug}/billing`} className="font-numeric text-2xl font-extrabold underline-offset-4 hover:underline sm:text-4xl">
                {formatVnd(billing.totals.outstanding)}
              </Link>
            </dd>
          </div>
        </dl>
      </section>

      <div className="grid gap-8 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-8">
          <section aria-labelledby="pinned" className="space-y-3">
            <h2 id="pinned" className="flex items-center gap-2 font-display text-2xl font-extrabold">
              <Megaphone className="size-6 text-bazan" aria-hidden="true" />
              {t("hub.pinned")}
            </h2>
            {announcements.length === 0 ? (
              <EmptyState pose="sleeping" message={t("hub.noAnnouncements")} />
            ) : (
              <ul className="grid gap-3">
                {announcements.map((a) => (
                  <li key={a.id} className="rounded-2xl border-2 border-border bg-card p-4">
                    <p className="font-display text-lg font-bold">{a.title}</p>
                    {a.body && <p className="mt-1 whitespace-pre-line text-ink-soft">{a.body}</p>}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="last-match" className="space-y-3">
            <h2 id="last-match" className="flex items-center gap-2 font-display text-2xl font-extrabold">
              <CalendarDays className="size-6 text-bazan" aria-hidden="true" />
              {t("hub.lastMatch")}
            </h2>
            {lastMatch ? (
              <Link
                href={`/${team.slug}/matches/${lastMatch.id}`}
                className="block overflow-hidden rounded-2xl border-2 border-espresso bg-card transition-transform hover:-translate-y-0.5 dark:border-crema/50"
              >
                <div className="flex items-center justify-between gap-4 p-5">
                  <div className="min-w-0">
                    <p className="label-caps text-ink-soft">
                      {format.dateTime(new Date(lastMatch.played_at), { dateStyle: "medium" })}
                    </p>
                    <p className="mt-1 truncate font-display text-xl font-bold">
                      {lastMatch.type === "internal"
                        ? `${lastMatch.side_a_name ?? "A"} – ${lastMatch.side_b_name ?? "B"}`
                        : `${team.shortName || team.name} – ${lastMatch.opponent_name ?? "?"}`}
                    </p>
                  </div>
                  <p
                    className={cn(
                      "shrink-0 rounded-2xl px-3 font-numeric text-5xl font-extrabold",
                      matchResult(lastMatch.type, lastMatch.goals_for, lastMatch.goals_against) === "W" && "text-ray",
                      matchResult(lastMatch.type, lastMatch.goals_for, lastMatch.goals_against) === "L" && "text-bazan",
                    )}
                  >
                    {lastMatch.goals_for}
                    <span className="text-ink-soft">–</span>
                    {lastMatch.goals_against}
                  </p>
                </div>
                <p className="border-t-2 border-dashed border-border px-5 py-2 text-sm font-semibold text-bazan">{t("hub.viewReport")}</p>
              </Link>
            ) : (
              <EmptyState message={t("states.emptyMatches")} />
            )}
          </section>
        </div>

        <aside className="space-y-8">
          <section aria-labelledby="top-scorers" className="space-y-3">
            <h2 id="top-scorers" className="flex items-center gap-2 font-display text-2xl font-extrabold">
              <Trophy className="size-6 text-daquy" aria-hidden="true" />
              {t("hub.topScorers")}
            </h2>
            <p className="label-caps -mt-2 text-ink-soft">{season ? season.name : t("hub.allTime")}</p>
            {topScorers.length === 0 ? (
              <div className="flex flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-border p-6 text-center">
                <ElephantMascot pose="waiting" className="w-28" />
                <p className="text-ink-soft">{t("hub.noScorers")}</p>
              </div>
            ) : (
              <ol className="grid gap-2">
                {topScorers.map((p, i) => (
                  <li key={p.playerId}>
                    <Link
                      href={`/${team.slug}/players/${p.playerId}`}
                      className={cn(
                        "flex items-center gap-3 rounded-2xl border-2 bg-card p-3 hover:bg-accent",
                        i === 0 ? "border-daquy" : "border-border",
                      )}
                    >
                      <span className={cn("font-numeric text-3xl font-extrabold", i === 0 ? "text-daquy" : "text-ink-soft")}>{i + 1}</span>
                      <span className="min-w-0 flex-1 truncate font-semibold">{p.name}</span>
                      <span className="flex items-center gap-1 font-numeric text-2xl font-bold">
                        <CoffeeBean className="size-5" />
                        {p.goals}
                      </span>
                    </Link>
                  </li>
                ))}
              </ol>
            )}
          </section>

          <Link
            href={`/${team.slug}/squad`}
            className="flex items-center gap-3 rounded-2xl border-2 border-espresso bg-daquy p-4 font-display text-lg font-bold text-espresso shadow-[4px_4px_0_0_var(--color-espresso)] transition-transform hover:-translate-y-0.5"
          >
            <Users className="size-6" aria-hidden="true" />
            {t("hub.viewSquad", { count: activeCount })}
          </Link>
        </aside>
      </div>
    </div>
  );
}
