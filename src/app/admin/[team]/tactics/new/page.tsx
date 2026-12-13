import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { PageHeader } from "@/components/admin/page-header";
import { Dribbling } from "@/components/states/dribbling";
import { buttonVariants } from "@/components/ui/button";
import { getTeamSettings } from "@/lib/admin-data";
import { requireTeamAdmin } from "@/lib/auth";
import { defaultFormation } from "@/lib/formations";
import { emptyBoard } from "@/lib/lineup";
import { todayInTeamZone } from "@/lib/server-dates";
import { cn } from "@/lib/utils";
import { EditorPage } from "../_board/editor-page";

export default function NewLineupPage({ params }: PageProps<"/admin/[team]/tactics/new">) {
  return (
    <Suspense fallback={<Dribbling />}>
      <NewLineup params={params} />
    </Suspense>
  );
}

async function NewLineup({ params }: { params: Promise<{ team: string }> }) {
  const { team: slug } = await params;
  const auth = await requireTeamAdmin(slug);
  if (!auth.ok) return null;
  const [settings, t] = await Promise.all([getTeamSettings(auth.team.id), getTranslations("tactics")]);
  const field = settings.default_field_type === 5 || settings.default_field_type === 11 ? settings.default_field_type : 7;
  const [, month, day] = todayInTeamZone().split("-");

  return (
    <>
      <Link href={`/admin/${slug}/tactics`} className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "-ml-2 mb-2")}>
        <ArrowLeft aria-hidden="true" />
        {t("back")}
      </Link>
      <PageHeader title={t("newTitle")} />
      <EditorPage
        teamSlug={slug}
        teamId={auth.team.id}
        initial={{
          id: null,
          name: t("defaultName", { date: `${day}/${month}` }),
          kitId: settings.default_kit_id ?? "",
          matchId: "",
          isTemplate: false,
          board: emptyBoard(defaultFormation(field)),
        }}
      />
    </>
  );
}
