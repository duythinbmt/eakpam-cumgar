import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { PageHeader } from "@/components/admin/page-header";
import { Dribbling } from "@/components/states/dribbling";
import { requireTeamAdmin } from "@/lib/auth";
import { getSheetContext } from "@/lib/match-sheet-data";
import { todayInTeamZone } from "@/lib/server-dates";
import { MatchSheet } from "../_sheet/match-sheet";
import { emptySheet } from "../_sheet/state";

export default function NewMatchPage({ params }: PageProps<"/admin/[team]/matches/new">) {
  return (
    <Suspense fallback={<Dribbling />}>
      <NewMatch params={params} />
    </Suspense>
  );
}

async function NewMatch({ params }: { params: Promise<{ team: string }> }) {
  const { team: slug } = await params;
  const auth = await requireTeamAdmin(slug);
  if (!auth.ok) return null;
  const [context, t] = await Promise.all([getSheetContext(auth.team.id), getTranslations("matchSheet")]);

  return (
    <>
      <PageHeader title={t("newTitle")} />
      <MatchSheet
        teamSlug={slug}
        teamId={auth.team.id}
        teamName={auth.team.name}
        context={context}
        // Smart default: today at 19:00 team time.
        initial={emptySheet(context.defaults, `${todayInTeamZone()}T19:00`)}
      />
    </>
  );
}
