import { Plus } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { PageHeader } from "@/components/admin/page-header";
import { Brewing } from "@/components/states/brewing";
import { buttonVariants } from "@/components/ui/button";
import { requireTeamAdmin } from "@/lib/auth";
import { getEditorContext, listLineupsForAdmin } from "@/lib/lineup-data";
import { teamKit } from "@/lib/team-kit";
import { getTeamBySlug } from "@/lib/teams";
import { LineupManager } from "./lineup-manager";

export default function TacticsAdminPage({ params }: PageProps<"/admin/[team]/tactics">) {
  return (
    <Suspense fallback={<Brewing />}>
      <Tactics params={params} />
    </Suspense>
  );
}

async function Tactics({ params }: { params: Promise<{ team: string }> }) {
  const { team: slug } = await params;
  const auth = await requireTeamAdmin(slug);
  if (!auth.ok) return null;
  const [lineups, context, team, t] = await Promise.all([
    listLineupsForAdmin(auth.team.id),
    getEditorContext(auth.team.id),
    getTeamBySlug(slug),
    getTranslations("tactics"),
  ]);

  return (
    <>
      <PageHeader
        title={t("title")}
        description={t("adminDescription")}
        action={
          <Link href={`/admin/${slug}/tactics/new`} className={buttonVariants({ size: "lg" })}>
            <Plus aria-hidden="true" />
            {t("new")}
          </Link>
        }
      />
      <LineupManager
        teamSlug={slug}
        lineups={lineups}
        matches={context.matches.map((m) => ({ id: m.id, playedAt: m.playedAt, label: m.label }))}
        teamKit={teamKit(team?.primaryColor ?? null, team?.secondaryColor ?? null)}
      />
    </>
  );
}
