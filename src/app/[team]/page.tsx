import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/states/empty-state";
import { getTeamBySlug } from "@/lib/teams";

// Placeholder until Phase 2 builds the Club Hub.
export default async function TeamPage({ params }: PageProps<"/[team]">) {
  const { team: slug } = await params;
  const team = await getTeamBySlug(slug);
  if (!team) notFound();
  const t = await getTranslations();

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-3xl bg-espresso bg-burlap px-6 py-10 text-cream">
        <p className="label-caps text-crema">{t("brand.tagline")}</p>
        <h1 className="mt-2 font-display text-4xl font-extrabold leading-none sm:text-6xl">{team.name}</h1>
        <p className="mt-3 max-w-md text-crema">{t("team.underConstruction")}</p>
      </section>
      <EmptyState message={t("states.emptyMatches")} />
    </div>
  );
}
