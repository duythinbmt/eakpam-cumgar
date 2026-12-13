import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { PageHeader } from "@/components/admin/page-header";
import { Dribbling } from "@/components/states/dribbling";
import { getTeamSettings, listPlayersForAdmin } from "@/lib/admin-data";
import { requireTeamAdmin } from "@/lib/auth";
import { todayInTeamZone } from "@/lib/server-dates";
import { publicAssetUrl } from "@/lib/supabase/public";
import { PlayersManager } from "./players-manager";

export default function PlayersPage({ params }: PageProps<"/admin/[team]/players">) {
  return (
    <Suspense fallback={<Dribbling />}>
      <Players params={params} />
    </Suspense>
  );
}

async function Players({ params }: { params: Promise<{ team: string }> }) {
  const { team: slug } = await params;
  const auth = await requireTeamAdmin(slug);
  if (!auth.ok) return null;
  const [players, team, t] = await Promise.all([
    listPlayersForAdmin(auth.team.id),
    getTeamSettings(auth.team.id),
    getTranslations("players"),
  ]);

  return (
    <>
      <PageHeader title={t("title")} description={t("description")} />
      <PlayersManager
        teamSlug={slug}
        teamId={auth.team.id}
        today={todayInTeamZone()}
        kit={{ primary: team.primary_color ?? "#B5452A", secondary: team.secondary_color ?? "#F4ECDF" }}
        players={players.map((p) => ({ ...p, avatarUrl: publicAssetUrl(p.avatar_path) }))}
      />
    </>
  );
}
