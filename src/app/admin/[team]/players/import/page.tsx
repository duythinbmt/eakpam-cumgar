import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { PageHeader } from "@/components/admin/page-header";
import { Dribbling } from "@/components/states/dribbling";
import { listPlayersForAdmin } from "@/lib/admin-data";
import { requireTeamAdmin } from "@/lib/auth";
import { todayInTeamZone } from "@/lib/server-dates";
import { ImportForm } from "./import-form";

export default function ImportPage({ params }: PageProps<"/admin/[team]/players/import">) {
  return (
    <Suspense fallback={<Dribbling />}>
      <Import params={params} />
    </Suspense>
  );
}

async function Import({ params }: { params: Promise<{ team: string }> }) {
  const { team: slug } = await params;
  const auth = await requireTeamAdmin(slug);
  if (!auth.ok) return null;
  const [players, t] = await Promise.all([listPlayersForAdmin(auth.team.id), getTranslations("import")]);
  const taken = players.filter((p) => p.status !== "left" && p.jersey_number !== null).map((p) => p.jersey_number as number);

  return (
    <>
      <PageHeader title={t("title")} description={t("description")} />
      <ImportForm teamSlug={slug} today={todayInTeamZone()} takenNumbers={taken} />
    </>
  );
}
