import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { PageHeader } from "@/components/admin/page-header";
import { Dribbling } from "@/components/states/dribbling";
import { buttonVariants } from "@/components/ui/button";
import { requireTeamAdmin } from "@/lib/auth";
import { getLineupForEdit } from "@/lib/lineup-data";
import { uuid } from "@/lib/schemas/common";
import { cn } from "@/lib/utils";
import { EditorPage } from "../_board/editor-page";

export default function EditLineupPage({ params }: PageProps<"/admin/[team]/tactics/[id]">) {
  return (
    <Suspense fallback={<Dribbling />}>
      <EditLineup params={params} />
    </Suspense>
  );
}

async function EditLineup({ params }: { params: Promise<{ team: string; id: string }> }) {
  const { team: slug, id } = await params;
  if (!uuid.safeParse(id).success) notFound();
  const auth = await requireTeamAdmin(slug);
  if (!auth.ok) return null;
  const [lineup, t] = await Promise.all([getLineupForEdit(auth.team.id, id), getTranslations("tactics")]);
  if (!lineup) notFound();

  return (
    <>
      <Link href={`/admin/${slug}/tactics`} className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "-ml-2 mb-2")}>
        <ArrowLeft aria-hidden="true" />
        {t("back")}
      </Link>
      <PageHeader title={t("editTitle")} />
      {/* key: a fresh editor after saving (router.refresh brings the saved state) */}
      <EditorPage key={JSON.stringify(lineup)} teamSlug={slug} teamId={auth.team.id} initial={lineup} />
    </>
  );
}
