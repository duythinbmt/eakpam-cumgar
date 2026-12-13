import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { PageHeader } from "@/components/admin/page-header";
import { Dribbling } from "@/components/states/dribbling";
import { requireTeamAdmin } from "@/lib/auth";
import { getMatchForEdit, getSheetContext } from "@/lib/match-sheet-data";
import { uuid } from "@/lib/schemas/common";
import { MatchSheet } from "../../_sheet/match-sheet";
import { sheetFromMatch } from "../../_sheet/state";

export default function EditMatchPage({ params }: PageProps<"/admin/[team]/matches/[id]/edit">) {
  return (
    <Suspense fallback={<Dribbling />}>
      <EditMatch params={params} />
    </Suspense>
  );
}

async function EditMatch({ params }: { params: Promise<{ team: string; id: string }> }) {
  const { team: slug, id } = await params;
  if (!uuid.safeParse(id).success) notFound();
  const auth = await requireTeamAdmin(slug);
  if (!auth.ok) return null;
  const [context, match, t] = await Promise.all([
    getSheetContext(auth.team.id),
    getMatchForEdit(auth.team.id, id),
    getTranslations("matchSheet"),
  ]);
  if (!match) notFound();

  return (
    <>
      <PageHeader title={t("editTitle")} />
      <MatchSheet teamSlug={slug} teamId={auth.team.id} teamName={auth.team.name} context={context} initial={sheetFromMatch(match)} />
    </>
  );
}
