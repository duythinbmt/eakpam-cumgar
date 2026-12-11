import { notFound } from "next/navigation";
import { getFormatter, getTranslations } from "next-intl/server";
import { CoffeeBean } from "@/components/brand/coffee-bean";
import { PaidStamp } from "@/components/brand/paid-stamp";
import { ThoCamBand } from "@/components/brand/tho-cam-band";
import { formatVnd } from "@/lib/money";
import { getPublicMatch } from "@/lib/public-data";
import { uuid } from "@/lib/schemas/common";
import { getTeamBySlug } from "@/lib/teams";

/** Simple match report. Phase 4 adds lineup, VietQR and share image. */
export default async function MatchReportPage({ params }: PageProps<"/[team]/matches/[id]">) {
  const { team: slug, id } = await params;
  if (!uuid.safeParse(id).success) notFound();
  const team = await getTeamBySlug(slug);
  if (!team) notFound();
  const [match, t, format] = await Promise.all([getPublicMatch(team.id, id), getTranslations("report"), getFormatter()]);
  if (!match) notFound();

  const internal = match.type === "internal";
  const home = internal ? (match.side_a_name ?? "A") : team.shortName || team.name;
  const away = internal ? (match.side_b_name ?? "B") : (match.opponent_name ?? "?");
  const people = match.match_participants.map((p) => ({
    ...p,
    name: p.players ? p.players.display_name || p.players.full_name : `${p.guest_name} (${t("guest")})`,
    number: p.players?.jersey_number ?? null,
  }));
  const scorers = people.filter((p) => p.goals > 0).sort((a, b) => b.goals - a.goals);
  const mvp = people.find((p) => p.id === match.mvp_participant_id);

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-3xl bg-espresso bg-burlap text-cream">
        <div className="space-y-4 px-6 py-8 text-center">
          <p className="label-caps text-crema">
            {format.dateTime(new Date(match.played_at), { dateStyle: "full", timeStyle: "short" })}
            {match.venue ? ` · ${match.venue}` : ""}
          </p>
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
            <p className="truncate font-display text-xl font-extrabold sm:text-3xl">{home}</p>
            <p className="font-numeric text-6xl font-extrabold sm:text-8xl">
              {match.goals_for}
              <span className="text-crema">–</span>
              {match.goals_against}
            </p>
            <p className="truncate font-display text-xl font-extrabold sm:text-3xl">{away}</p>
          </div>
          <p className="label-caps text-crema">
            {t(`types.${match.type}`)} · {t("fieldN", { n: match.field_type })}
          </p>
        </div>
        <ThoCamBand className="text-cream" />
      </section>

      {(scorers.length > 0 || mvp || match.opponent_own_goals > 0) && (
        <section className="space-y-2 rounded-2xl border-2 border-border bg-card p-4">
          <h2 className="font-display text-xl font-extrabold">{t("scorers")}</h2>
          <ul className="space-y-1">
            {scorers.map((p) => (
              <li key={p.id} className="flex items-center gap-2">
                <span className="flex">
                  {Array.from({ length: p.goals }, (_, i) => (
                    <CoffeeBean key={i} className="size-4" />
                  ))}
                </span>
                <span className="font-semibold">{p.name}</span>
              </li>
            ))}
            {match.opponent_own_goals > 0 && <li className="text-ink-soft">{t("ownGoals", { count: match.opponent_own_goals })}</li>}
          </ul>
          {mvp && <p className="pt-2 font-semibold text-daquy-foreground"><span className="rounded-full bg-daquy px-3 py-1">{t("mvp", { name: mvp.name })}</span></p>}
        </section>
      )}

      <section className="space-y-3">
        <h2 className="font-display text-xl font-extrabold">
          {t("split", { people: people.length, total: formatVnd(match.total_cost) })}
        </h2>
        <ul className="divide-y-2 divide-dashed divide-border rounded-2xl border-2 border-border bg-card">
          {people.map((p) => (
            <li key={p.id} className="flex items-center gap-3 p-3">
              <span className="w-8 font-numeric text-lg text-ink-soft">{p.number ?? ""}</span>
              <span className="min-w-0 flex-1 truncate font-semibold">{p.name}</span>
              <span className="font-numeric text-lg font-bold">{formatVnd(p.amount_due)}</span>
              <PaidStamp paid={p.is_paid} label={p.is_paid ? t("paid") : t("unpaid")} className="text-xs" />
            </li>
          ))}
        </ul>
      </section>

      {match.note && <p className="whitespace-pre-line rounded-2xl bg-muted p-4 text-ink-soft">{match.note}</p>}
    </div>
  );
}
