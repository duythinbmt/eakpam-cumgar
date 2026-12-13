import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { PageHeader } from "@/components/admin/page-header";
import { Dribbling } from "@/components/states/dribbling";
import { listSeasons } from "@/lib/admin-data";
import { requireTeamAdmin } from "@/lib/auth";
import { todayInTeamZone } from "@/lib/server-dates";
import { SeasonsManager } from "./seasons-manager";

export default function SeasonsPage({ params }: PageProps<"/admin/[team]/seasons">) {
  return (
    <Suspense fallback={<Dribbling />}>
      <Seasons params={params} />
    </Suspense>
  );
}

async function Seasons({ params }: { params: Promise<{ team: string }> }) {
  const { team: slug } = await params;
  const auth = await requireTeamAdmin(slug);
  if (!auth.ok) return null;
  const [seasons, t] = await Promise.all([listSeasons(auth.team.id), getTranslations("seasons")]);
  return (
    <>
      <PageHeader title={t("title")} description={t("description")} />
      <SeasonsManager teamSlug={slug} seasons={seasons} today={todayInTeamZone()} />
    </>
  );
}
