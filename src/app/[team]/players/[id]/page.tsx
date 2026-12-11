import { ArrowLeft, Flame, Star, Trophy } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations } from "next-intl/server";
import { VietQrSheet } from "@/components/billing/vietqr-sheet";
import { CoffeeBean } from "@/components/brand/coffee-bean";
import { PaidStamp } from "@/components/brand/paid-stamp";
import { OriginCard } from "@/components/player/origin-card";
import { ShareButton } from "@/components/share/share-button";
import { EmptyState } from "@/components/states/empty-state";
import { FieldTypeBar } from "@/components/stats/field-type-bar";
import { GoalsByMonthChart } from "@/components/stats/goals-by-month-chart";
import { PeriodFilter } from "@/components/stats/period-filter";
import { HeatPitch } from "@/components/tactics/heat-pitch";
import { buttonVariants } from "@/components/ui/button";
import { matchResult } from "@/lib/match-result";
import { slotHeat } from "@/lib/formations";
import { formatVnd } from "@/lib/money";
import { parsePeriod, periodArgs } from "@/lib/period";
import { getBilling, getMatchList, getPlayerMatchLog, getProfileStats, getPublicPlayer, getReferenceYear, getSeasons } from "@/lib/public-data";
import { uuid } from "@/lib/schemas/common";
import { tallyBadge } from "@/lib/stats";
import { teamKit } from "@/lib/team-kit";
import { getTeamBySlug } from "@/lib/teams";
import { cn } from "@/lib/utils";
import { canUseVietQr, transferNote } from "@/lib/vietqr";

const TZ = "Asia/Ho_Chi_Minh";
const dayOf = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date(iso));
const yearOf = (iso: string) => Number(dayOf(iso).slice(0, 4));

export async function generateMetadata({ params }: PageProps<"/[team]/players/[id]">): Promise<Metadata> {
  const { team: slug, id } = await params;
  if (!uuid.safeParse(id).success) return {};
  const team = await getTeamBySlug(slug);
  const player = team ? await getPublicPlayer(team.id, id) : null;
  if (!player || !team) return {};
  const t = await getTranslations("meta");
  const name = player.display_name || player.full_name;
  return player && team
    ? { title: `${name} · ${team.name}`, description: t("playerDescription", { name, team: team.name }), openGraph: { images: [{ url: `/${slug}/players/${id}/og`, width: 1080, height: 1350 }] } }
    : {};
}

export default async function PlayerPage({ params, searchParams }: PageProps<"/[team]/players/[id]">) {
  const { team: slug, id } = await params;
  if (!uuid.safeParse(id).success) notFound();
  const team = await getTeamBySlug(slug);
  if (!team) notFound();
  const query = await searchParams;
  const period = parsePeriod(query.period);
  const args = periodArgs(period);

  const [player, stats, log, billing, matches, seasons, year, t, format] = await Promise.all([
    getPublicPlayer(team.id, id),
    getProfileStats(team.id, id, args),
    getPlayerMatchLog(team.id, id),
    getBilling(team.id),
    getMatchList(team.id),
    getSeasons(team.id),
    getReferenceYear(),
    getTranslations("profile"),
    getFormatter(),
  ]);
  if (!player) notFound();

  const name = player.display_name || player.full_name;
  const kit = teamKit(team);
  const years = [...new Set(matches.map((m) => yearOf(m.played_at)))].sort((a, b) => b - a);
  const filteredLog = log.filter((m) =>
    period.kind === "year" ? yearOf(m.playedAt) === period.year : period.kind === "season" ? m.seasonId === period.seasonId : true,
  );
  const finance = billing.people.find((p) => p.playerId === id);
  const bank = { bin: team.bank.bin ?? "", accountNo: team.bank.accountNo ?? "", accountName: team.bank.accountName };
  const best = tallyBadge(stats.max_goals_in_match);

  const tiles: { label: string; value: string; accent?: boolean }[] = [
    { label: t("tiles.matches"), value: String(stats.matches_played) },
    { label: t("tiles.attendance"), value: `${stats.attendance_pct}%` },
    { label: t("tiles.goals"), value: String(stats.goals), accent: true },
    { label: t("tiles.perMatch"), value: format.number(stats.goals_per_match, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) },
    { label: t("tiles.mvp"), value: String(stats.mvp_count) },
    { label: t("tiles.winRate"), value: `${stats.win_rate_pct}%` },
    { label: t("tiles.streak"), value: String(stats.longest_scoring_streak) },
    { label: t("tiles.best"), value: String(stats.max_goals_in_match) },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href={`/${slug}/squad`} className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "-ml-2")}>
          <ArrowLeft aria-hidden="true" />
          {t("back")}
        </Link>
        <PeriodFilter years={years} seasons={seasons.map((s) => ({ id: s.id, name: s.name }))} className="w-full sm:w-auto" />
      </div>

      <div className="grid gap-6 lg:grid-cols-[22rem_1fr]">
        <div className="space-y-4">
          <OriginCard
            referenceYear={year}
            kit={kit}
            player={{
              number: player.jersey_number,
              fullName: player.full_name,
              displayName: player.display_name,
              birthYear: player.birth_year,
              position: player.position,
              foot: player.preferred_foot,
              avatarUrl: player.avatarUrl,
              stats: { matches: stats.matches_played, goals: stats.goals, attendancePct: stats.attendance_pct },
            }}
          />
          <ShareButton imagePath={`/${slug}/players/${id}/og`} fileName={`cau-thu-${player.jersey_number ?? "x"}`} title={`${name} · ${team.name}`} className="w-full" />
          <div className="flex flex-wrap gap-2">
            <span className="label-caps rounded-full bg-muted px-3 py-1.5">{t(`status.${player.status}`)}</span>
            <span className="label-caps rounded-full bg-muted px-3 py-1.5">
              {t("joined", { date: format.dateTime(new Date(`${player.joined_on}T12:00:00+07:00`), { dateStyle: "medium" }) })}
            </span>
            {stats.hat_tricks > 0 && (
              <span className="label-caps inline-flex items-center gap-1 rounded-full bg-daquy px-3 py-1.5 text-daquy-foreground">
                <Flame className="size-3.5" aria-hidden="true" />
                {t("hatTricks", { count: stats.hat_tricks })}
              </span>
            )}
            {stats.pokers > 0 && (
              <span className="label-caps inline-flex items-center gap-1 rounded-full bg-bazan px-3 py-1.5 text-bazan-foreground">
                <Trophy className="size-3.5" aria-hidden="true" />
                {t("pokers", { count: stats.pokers })}
              </span>
            )}
          </div>
        </div>

        <div className="space-y-8">
          <section aria-labelledby="numbers" className="space-y-3">
            <h2 id="numbers" className="font-display text-2xl font-extrabold">
              {t("numbers")}
            </h2>
            <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {tiles.map((tile) => (
                <div key={tile.label} className={cn("rounded-2xl border-2 p-3", tile.accent ? "border-espresso bg-daquy/20 dark:border-crema/50" : "border-border bg-card")}>
                  <dt className="label-caps text-ink-soft">{tile.label}</dt>
                  <dd className="font-numeric text-3xl font-extrabold">{tile.value}</dd>
                </div>
              ))}
            </dl>
            <p className="text-sm text-ink-soft">
              {t("record", { w: stats.wins, d: stats.draws, l: stats.losses })}
              {best && stats.best_match_id && (
                <>
                  {" · "}
                  <Link href={`/${slug}/matches/${stats.best_match_id}`} className="font-semibold text-bazan underline-offset-4 hover:underline">
                    {t(`badge.${best}`)}
                  </Link>
                </>
              )}
            </p>
          </section>

          {stats.matches_played > 0 && (
            <section className="grid gap-6 rounded-2xl border-2 border-border bg-card p-4 md:grid-cols-[1fr_16rem]">
              <GoalsByMonthChart data={stats.goals_by_month} />
              <FieldTypeBar counts={stats.field_types} />
            </section>
          )}

          <section aria-labelledby="tactics" className="space-y-3">
            <div className="space-y-1">
              <h2 id="tactics" className="font-display text-2xl font-extrabold">
                {t("tacticsTitle")}
              </h2>
              <p className="text-sm text-ink-soft">{t("tacticsHint")}</p>
            </div>
            {slotHeat(stats.positions).length > 0 ? (
              <div className="rounded-2xl border-2 border-border bg-card p-4">
                <HeatPitch positions={stats.positions} />
              </div>
            ) : (
              <p className="rounded-2xl border-2 border-dashed border-border p-4 text-sm text-ink-soft">{t("noPositions")}</p>
            )}
          </section>

          <section aria-labelledby="log" className="space-y-3">
            <h2 id="log" className="font-display text-2xl font-extrabold">
              {t("log")}
            </h2>
            {filteredLog.length === 0 ? (
              <EmptyState pose="sleeping" message={t("noMatches")} />
            ) : (
              <ul className="divide-y-2 divide-dashed divide-border rounded-2xl border-2 border-border bg-card">
                {filteredLog.map((m) => {
                  const result = matchResult(m.type, m.goalsFor, m.goalsAgainst);
                  const badge = tallyBadge(m.goals);
                  return (
                    <li key={m.matchId}>
                      <Link href={`/${slug}/matches/${m.matchId}`} className="flex items-center gap-3 p-3 hover:bg-accent">
                        <span className="w-12 shrink-0 font-numeric text-ink-soft">
                          {format.dateTime(new Date(m.playedAt), { day: "2-digit", month: "2-digit" })}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-semibold">
                            {m.label}
                            {m.isMvp && <Star className="ml-1 inline size-4 fill-daquy text-daquy" aria-label={t("mvpBadge")} />}
                          </span>
                          <span className="block text-xs text-ink-soft">
                            {t(`types.${m.type}`)} · {t("fieldN", { n: m.fieldType })}
                            {badge && <span className="ml-1 font-bold text-bazan">· {t(`badge.${badge}`)}</span>}
                          </span>
                        </span>
                        {m.goals > 0 && (
                          <span className="flex items-center gap-0.5 font-numeric font-bold">
                            <CoffeeBean className="size-4" />
                            {m.goals}
                          </span>
                        )}
                        <span
                          className={cn(
                            "w-14 rounded-lg py-0.5 text-center font-numeric text-lg font-bold",
                            result === "W" && "bg-ray text-ray-foreground",
                            result === "L" && "bg-bazan text-bazan-foreground",
                            (result === "D" || !result) && "bg-muted",
                          )}
                        >
                          {m.goalsFor}–{m.goalsAgainst}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section aria-labelledby="finance" className="space-y-3">
            <h2 id="finance" className="font-display text-2xl font-extrabold">
              {t("finance")}
            </h2>
            {!finance ? (
              <p className="text-ink-soft">{t("noFinance")}</p>
            ) : (
              <div className="space-y-3 rounded-2xl border-2 border-border bg-card p-4">
                <dl className="grid grid-cols-3 gap-2 text-center">
                  <div>
                    <dt className="label-caps text-ink-soft">{t("due")}</dt>
                    <dd className="font-numeric text-xl font-extrabold">{formatVnd(finance.totalDue)}</dd>
                  </div>
                  <div>
                    <dt className="label-caps text-ink-soft">{t("paid")}</dt>
                    <dd className="font-numeric text-xl font-extrabold text-ray">{formatVnd(finance.totalPaid)}</dd>
                  </div>
                  <div>
                    <dt className="label-caps text-ink-soft">{t("outstanding")}</dt>
                    <dd className="font-numeric text-xl font-extrabold text-bazan">{formatVnd(finance.outstanding)}</dd>
                  </div>
                </dl>
                {finance.outstanding > 0 && canUseVietQr(bank) && (
                  <VietQrSheet
                    bank={bank}
                    amount={finance.outstanding}
                    note={transferNote(`${name} tra het`)}
                    title={t("payAllTitle", { name })}
                    label={t("payAll", { amount: formatVnd(finance.outstanding) })}
                    size="lg"
                    className="w-full"
                  />
                )}
                <ul className="divide-y divide-dashed divide-border text-sm">
                  {finance.lines.map((l) => (
                    <li key={l.participantId} className="flex items-center gap-3 py-2">
                      <span className="min-w-0 flex-1 truncate">
                        <span className="font-numeric text-ink-soft">{format.dateTime(new Date(l.playedAt), { day: "2-digit", month: "2-digit" })}</span> {l.label}
                      </span>
                      <span className="font-numeric font-bold">{formatVnd(l.amount)}</span>
                      <PaidStamp paid={l.isPaid} label={l.isPaid ? t("stampPaid") : t("stampUnpaid")} className="text-xs" />
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
