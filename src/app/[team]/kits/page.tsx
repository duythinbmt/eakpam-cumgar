import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/states/empty-state";
import { groupKitsBySeason } from "@/lib/kits";
import { getKits } from "@/lib/public-data";
import { getTeamBySlug } from "@/lib/teams";
import { KitGallery } from "./kit-gallery";

export async function generateMetadata({ params }: PageProps<"/[team]/kits">): Promise<Metadata> {
  const { team: slug } = await params;
  const [team, t] = await Promise.all([getTeamBySlug(slug), getTranslations("nav")]);
  return { title: team ? `${t("kits")} · ${team.name}` : t("kits") };
}

/** Kit Room: kits grouped by season, newest season first. */
export default async function KitsPage({ params }: PageProps<"/[team]/kits">) {
  const { team: slug } = await params;
  const team = await getTeamBySlug(slug);
  if (!team) notFound();
  const [kits, t] = await Promise.all([getKits(team.id), getTranslations("kits")]);

  const groups = groupKitsBySeason(kits);

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <p className="label-caps text-bazan">{team.name}</p>
        <h1 className="font-display text-4xl font-extrabold">{t("title")}</h1>
        <p className="text-ink-soft">{t("publicDescription")}</p>
      </header>
      {kits.length === 0 ? (
        <EmptyState message={t("empty")} />
      ) : (
        <KitGallery
          teamLabel={team.shortName || team.name}
          groups={groups.map((g) => ({ title: g.season ? t("seasonTitle", { season: g.season }) : t("noSeason"), kits: g.kits }))}
        />
      )}
    </div>
  );
}
