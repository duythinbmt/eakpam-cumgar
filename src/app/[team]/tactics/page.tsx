import { Star } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/states/empty-state";
import { BoardThumb } from "@/components/tactics/board-thumb";
import { getPublicLineups } from "@/lib/lineup-data";
import type { LineupView } from "@/lib/lineup-view";
import { teamKit } from "@/lib/team-kit";
import { getTeamBySlug } from "@/lib/teams";

export async function generateMetadata({ params }: PageProps<"/[team]/tactics">): Promise<Metadata> {
  const { team: slug } = await params;
  const [team, t] = await Promise.all([getTeamBySlug(slug), getTranslations("nav")]);
  return { title: team ? `${t("tactics")} · ${team.name}` : t("tactics") };
}

export default async function TacticsPage({ params }: PageProps<"/[team]/tactics">) {
  const { team: slug } = await params;
  const team = await getTeamBySlug(slug);
  if (!team) notFound();
  const [lineups, t, format] = await Promise.all([getPublicLineups(team.id), getTranslations("tactics"), getFormatter()]);
  const kit = teamKit(team.primaryColor, team.secondaryColor);

  const card = (l: LineupView) => (
    <li key={l.id}>
      <Link
        href={`/${slug}/tactics/${l.id}`}
        className="flex h-full gap-3 rounded-2xl border-2 border-border bg-card p-3 transition-colors hover:border-espresso dark:hover:border-crema/60"
      >
        <BoardThumb lineup={l} kit={kit} />
        <span className="min-w-0 flex-1 space-y-1">
          <span className="block truncate font-display text-lg font-extrabold">{l.name}</span>
          <span className="block font-numeric text-ink-soft">{t("formationLabel", { n: l.fieldType, formation: l.formation })}</span>
          <span className="block text-sm">
            {l.isTemplate ? (
              <span className="label-caps inline-flex items-center gap-1">
                <Star className="size-3.5 fill-daquy text-daquy" aria-hidden="true" />
                {t("template")}
              </span>
            ) : l.match ? (
              t("attachedTo", { label: l.match.label, date: format.dateTime(new Date(l.match.playedAt), { day: "2-digit", month: "2-digit", year: "numeric" }) })
            ) : (
              <span className="text-ink-soft">{t("playersCount", { count: l.count })}</span>
            )}
          </span>
        </span>
      </Link>
    </li>
  );

  const matchLineups = lineups.filter((l) => !l.isTemplate);
  const templates = lineups.filter((l) => l.isTemplate);

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <p className="label-caps text-bazan">{team.name}</p>
        <h1 className="font-display text-4xl font-extrabold">{t("title")}</h1>
        <p className="text-ink-soft">{t("publicDescription")}</p>
      </header>
      {lineups.length === 0 ? (
        <EmptyState message={t("empty")} />
      ) : (
        <>
          {matchLineups.length > 0 && (
            <section aria-labelledby="lineups" className="space-y-3">
              <h2 id="lineups" className="font-display text-2xl font-extrabold">
                {t("lineups")}
              </h2>
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{matchLineups.map(card)}</ul>
            </section>
          )}
          {templates.length > 0 && (
            <section aria-labelledby="templates" className="space-y-3">
              <h2 id="templates" className="font-display text-2xl font-extrabold">
                {t("templates")}
              </h2>
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{templates.map(card)}</ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}
