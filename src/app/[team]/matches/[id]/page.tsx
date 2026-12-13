import { ArrowLeft, Star } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations } from "next-intl/server";
import { VietQrSheet } from "@/components/billing/vietqr-sheet";
import { CoffeeBean } from "@/components/brand/coffee-bean";
import { ElephantMascot } from "@/components/brand/elephant-mascot";
import { KitShirt, type KitPattern } from "@/components/brand/kit-shirt";
import { PaidStamp } from "@/components/brand/paid-stamp";
import { ThoCamBand } from "@/components/brand/tho-cam-band";
import { ShareButton } from "@/components/share/share-button";
import { BoardView } from "@/components/tactics/board-view";
import { buttonVariants } from "@/components/ui/button";
import { accountFor } from "@/lib/bank-accounts";
import { matchResult } from "@/lib/match-result";
import { getMatchLineup } from "@/lib/lineup-data";
import { formatVnd } from "@/lib/money";
import { getPublicMatch } from "@/lib/public-data";
import { uuid } from "@/lib/schemas/common";
import { teamKit } from "@/lib/team-kit";
import { getTeamBySlug } from "@/lib/teams";
import { cn } from "@/lib/utils";
import { canUseVietQr, dayMonthInZone, transferNote } from "@/lib/vietqr";

export async function generateMetadata({ params }: PageProps<"/[team]/matches/[id]">): Promise<Metadata> {
  const { team: slug, id } = await params;
  if (!uuid.safeParse(id).success) return {};
  const team = await getTeamBySlug(slug);
  const match = team ? await getPublicMatch(team.id, id) : null;
  if (!team || !match) return {};
  const away = match.type === "internal" ? (match.side_b_name ?? "B") : (match.opponent_name ?? "?");
  const home = match.type === "internal" ? (match.side_a_name ?? "A") : team.shortName || team.name;
  const [t, format] = await Promise.all([getTranslations("meta"), getFormatter()]);
  const score = `${match.goals_for}–${match.goals_against}`;
  return {
    title: `${home} ${score} ${away}`,
    description: t("matchDescription", { home, away, score, team: team.name, date: format.dateTime(new Date(match.played_at), { dateStyle: "medium" }) }),
    openGraph: { images: [{ url: `/${slug}/matches/${id}/og`, width: 1080, height: 1350 }] },
  };
}

/** Match Report. */
export default async function MatchReportPage({ params }: PageProps<"/[team]/matches/[id]">) {
  const { team: slug, id } = await params;
  if (!uuid.safeParse(id).success) notFound();
  const team = await getTeamBySlug(slug);
  if (!team) notFound();
  const [match, lineup, t, format] = await Promise.all([
    getPublicMatch(team.id, id),
    getMatchLineup(team.id, id),
    getTranslations("report"),
    getFormatter(),
  ]);
  if (!match) notFound();

  const internal = match.type === "internal";
  const result = matchResult(match.type, match.goals_for, match.goals_against);
  const home = internal ? (match.side_a_name ?? t("sideA")) : team.shortName || team.name;
  const away = internal ? (match.side_b_name ?? t("sideB")) : (match.opponent_name ?? "?");
  const kit = match.kits
    ? {
        primary: match.kits.primary_color,
        secondary: match.kits.secondary_color,
        numberColor: match.kits.number_color,
        pattern: match.kits.pattern as KitPattern,
      }
    : teamKit(team);

  const people = match.match_participants
    .map((p) => ({
      ...p,
      isGuest: !p.player_id,
      name: p.players ? p.players.display_name || p.players.full_name : (p.guest_name ?? "?"),
      number: p.jersey_number ?? p.players?.jersey_number ?? null,
      isMvp: p.id === match.mvp_participant_id,
    }))
    .sort((a, b) => (a.number ?? 999) - (b.number ?? 999) || a.name.localeCompare(b.name));
  const mvp = people.find((p) => p.isMvp);
  // The account chosen for this match (or the team default).
  const bank = accountFor(team.bankAccounts, match.bank_account_id);
  const qrReady = bank !== null && canUseVietQr(bank);
  const dm = dayMonthInZone(match.played_at);
  const paidCount = people.filter((p) => p.is_paid).length;

  const sides = internal ? (["A", "B"] as const) : ([null] as const);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link href={`/${slug}/matches`} className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "-ml-2")}>
          <ArrowLeft aria-hidden="true" />
          {t("back")}
        </Link>
        <ShareButton imagePath={`/${slug}/matches/${id}/og`} fileName={`ket-qua-${dm.day}-${dm.month}`} title={`${home} ${match.goals_for}–${match.goals_against} ${away}`} />
      </div>

      {/* Scoreline */}
      <section className="overflow-hidden rounded-3xl bg-espresso bg-burlap text-cream">
        <div className="space-y-4 px-5 py-8 text-center sm:px-10">
          <p className="label-caps text-crema">
            {format.dateTime(new Date(match.played_at), { dateStyle: "full", timeStyle: "short" })}
            {match.venue ? ` · ${match.venue}` : ""}
          </p>
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
            <p className="break-words font-display text-xl font-extrabold sm:text-3xl">{home}</p>
            <p className="font-numeric text-7xl leading-none font-extrabold sm:text-9xl">
              {match.goals_for}
              <span className="text-crema">–</span>
              {match.goals_against}
            </p>
            <p className="break-words font-display text-xl font-extrabold sm:text-3xl">{away}</p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2">
            {result && (
              <span
                className={cn(
                  "label-caps rounded-full px-3 py-1",
                  result === "W" && "bg-ray text-ray-foreground",
                  result === "D" && "bg-daquy text-daquy-foreground",
                  result === "L" && "bg-bazan text-bazan-foreground",
                )}
              >
                {t(`result.${result}`)}
              </span>
            )}
            <span className="label-caps rounded-full bg-cream/15 px-3 py-1">{t(`types.${match.type}`)}</span>
            <span className="label-caps rounded-full bg-cream/15 px-3 py-1">{t("fieldN", { n: match.field_type })}</span>
            <span className="label-caps rounded-full bg-cream/15 px-3 py-1">{t("peopleCount", { count: people.length })}</span>
          </div>
        </div>
        <ThoCamBand className="text-cream" />
      </section>

      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-6">
          {/* Players */}
          <section aria-labelledby="players" className="space-y-3">
            <h2 id="players" className="font-display text-2xl font-extrabold">
              {t("players")}
            </h2>
            {mvp && (
              <p className="flex items-center gap-2 rounded-2xl border-2 border-daquy bg-daquy/15 p-3 font-semibold">
                <Star className="size-5 fill-daquy text-daquy" aria-hidden="true" />
                {t("mvp", { name: mvp.name })}
              </p>
            )}
            <div className={cn("grid gap-4", internal && "sm:grid-cols-2")}>
              {sides.map((side) => {
                const list = people.filter((p) => side === null || p.side === side);
                return (
                  <div key={side ?? "all"} className="space-y-2">
                    {side && <h3 className="label-caps text-ink-soft">{side === "A" ? home : away}</h3>}
                    <ul className="divide-y-2 divide-dashed divide-border rounded-2xl border-2 border-border bg-card">
                      {list.map((p) => (
                        <li key={p.id} className="flex items-center gap-3 p-3">
                          <KitShirt {...kit} number={p.number} className="w-9 shrink-0" />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-semibold">
                              {p.name}
                              {p.isMvp && <Star className="ml-1.5 inline size-4 fill-daquy text-daquy" aria-label={t("mvpBadge")} />}
                            </span>
                            {p.isGuest && <span className="label-caps text-ink-soft">{t("guest")}</span>}
                          </span>
                          {p.goals > 0 && (
                            <span className="flex items-center" role="img" aria-label={t("goals", { count: p.goals })}>
                              {Array.from({ length: Math.min(p.goals, 6) }, (_, i) => (
                                <CoffeeBean key={i} className="size-5" />
                              ))}
                              {p.goals > 6 && <span className="ml-1 font-numeric font-bold">×{p.goals}</span>}
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
            {match.opponent_own_goals > 0 && <p className="text-sm text-ink-soft">{t("ownGoals", { count: match.opponent_own_goals })}</p>}
          </section>

          {/* Billing */}
          <section aria-labelledby="billing" className="space-y-3">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <h2 id="billing" className="font-display text-2xl font-extrabold">
                {t("billing")}
              </h2>
              <p className="font-numeric text-lg text-ink-soft">
                {t("billingSummary", { total: formatVnd(match.total_cost), paid: paidCount, people: people.length })}
              </p>
            </div>
            <ul className="divide-y-2 divide-dashed divide-border rounded-2xl border-2 border-border bg-card">
              {people.map((p) => (
                <li key={p.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 p-3">
                  <span className="w-7 font-numeric text-lg text-ink-soft">{p.number ?? ""}</span>
                  <span className="min-w-0 flex-1 basis-32 font-semibold break-words">{p.name}</span>
                  <span className="font-numeric text-lg font-bold">{formatVnd(p.amount_due)}</span>
                  <PaidStamp paid={p.is_paid} label={p.is_paid ? t("paid") : t("unpaid")} className="text-xs" />
                  {!p.is_paid && p.amount_due > 0 && qrReady && (
                    <VietQrSheet
                      bank={bank}
                      amount={p.amount_due}
                      note={transferNote(p.name, dm)}
                      title={t("qrTitle", { name: p.name })}
                    />
                  )}
                </li>
              ))}
            </ul>
            {!qrReady && <p className="text-sm text-ink-soft">{t("noBank")}</p>}
          </section>

          {match.note && <p className="whitespace-pre-line rounded-2xl bg-muted p-4 text-ink-soft">{match.note}</p>}
        </div>

        <aside className="space-y-4">
          <section
            aria-labelledby="lineup"
            className={cn("space-y-3 rounded-2xl border-2 p-4", lineup ? "border-border bg-card" : "border-dashed border-border text-center")}
          >
            <h2 id="lineup" className="font-display text-xl font-extrabold">
              {t("lineup")}
              {lineup && <span className="ml-2 font-numeric text-base font-bold text-ink-soft">{lineup.formation}</span>}
            </h2>
            {lineup ? (
              <>
                <BoardView lineup={lineup} kit={kit} orientation="portrait" dense className="mx-auto max-w-72" />
                <Link href={`/${slug}/tactics/${lineup.id}`} className={cn(buttonVariants({ variant: "outline", size: "sm" }), "w-full")}>
                  {t("viewLineup")}
                </Link>
              </>
            ) : (
              <>
                <div className="pitch-farm mx-auto flex aspect-[3/4] max-w-56 items-center justify-center rounded-xl">
                  <KitShirt {...kit} className="w-16 opacity-90" />
                </div>
                <ElephantMascot pose="sleeping" className="mx-auto w-24" />
                <p className="text-sm text-ink-soft">{t("noLineup")}</p>
              </>
            )}
          </section>
          {match.kits && (
            <p className="text-center text-sm text-ink-soft">{t("kit", { name: match.kits.name })}</p>
          )}
        </aside>
      </div>
    </div>
  );
}
