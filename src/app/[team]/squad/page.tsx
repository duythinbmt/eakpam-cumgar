import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { getReferenceYear, getSquad } from "@/lib/public-data";
import { teamKit } from "@/lib/team-kit";
import { getTeamBySlug } from "@/lib/teams";
import { SquadGrid } from "./squad-grid";

export async function generateMetadata({ params }: PageProps<"/[team]/squad">): Promise<Metadata> {
  const { team: slug } = await params;
  const [team, t] = await Promise.all([getTeamBySlug(slug), getTranslations("nav")]);
  return { title: team ? `${t("squad")} · ${team.name}` : t("squad") };
}

export default async function SquadPage({ params }: PageProps<"/[team]/squad">) {
  const { team: slug } = await params;
  const team = await getTeamBySlug(slug);
  if (!team) notFound();
  const [squad, year, t] = await Promise.all([getSquad(team.id), getReferenceYear(), getTranslations("squad")]);

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <p className="label-caps text-bazan">{team.name}</p>
        <h1 className="font-display text-4xl font-extrabold">{t("title")}</h1>
        <p className="text-ink-soft">{t("description")}</p>
      </header>
      <SquadGrid players={squad} referenceYear={year} kit={teamKit(team.primaryColor, team.secondaryColor)} teamSlug={team.slug} />
    </div>
  );
}
