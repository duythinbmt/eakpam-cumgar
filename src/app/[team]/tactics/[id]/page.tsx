import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations } from "next-intl/server";
import { ShareButton } from "@/components/share/share-button";
import { BoardView } from "@/components/tactics/board-view";
import { buttonVariants } from "@/components/ui/button";
import { getPublicLineup } from "@/lib/lineup-data";
import { uuid } from "@/lib/schemas/common";
import { teamKit } from "@/lib/team-kit";
import { getTeamBySlug } from "@/lib/teams";
import { cn } from "@/lib/utils";

export async function generateMetadata({ params }: PageProps<"/[team]/tactics/[id]">): Promise<Metadata> {
  const { team: slug, id } = await params;
  if (!uuid.safeParse(id).success) return {};
  const team = await getTeamBySlug(slug);
  const lineup = team ? await getPublicLineup(team.id, id) : null;
  return lineup && team ? { title: `${lineup.name} · ${team.name}`, openGraph: { images: [{ url: `/${slug}/tactics/${id}/og`, width: 1080, height: 1350 }] } } : {};
}

/** Read-only tactics board. */
export default async function LineupPage({ params }: PageProps<"/[team]/tactics/[id]">) {
  const { team: slug, id } = await params;
  if (!uuid.safeParse(id).success) notFound();
  const team = await getTeamBySlug(slug);
  if (!team) notFound();
  const [lineup, t, format] = await Promise.all([getPublicLineup(team.id, id), getTranslations("tactics"), getFormatter()]);
  if (!lineup) notFound();

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link href={`/${slug}/tactics`} className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "-ml-2")}>
          <ArrowLeft aria-hidden="true" />
          {t("back")}
        </Link>
        <ShareButton imagePath={`/${slug}/tactics/${id}/og`} fileName={`doi-hinh-${lineup.formation}`} title={`${lineup.name} · ${team.name}`} />
      </div>
      <header className="space-y-1">
        <p className="label-caps text-bazan">
          {t("formationLabel", { n: lineup.fieldType, formation: lineup.formation })}
          {lineup.isTemplate && ` · ${t("template")}`}
        </p>
        <h1 className="font-display text-3xl font-extrabold sm:text-4xl">{lineup.name}</h1>
        {lineup.match && (
          <Link href={`/${slug}/matches/${lineup.match.id}`} className="font-semibold text-bazan underline-offset-4 hover:underline">
            {t("attachedTo", {
              label: lineup.match.label,
              date: format.dateTime(new Date(lineup.match.playedAt), { day: "2-digit", month: "2-digit", year: "numeric" }),
            })}
          </Link>
        )}
      </header>
      {lineup.count === 0 && <p className="text-ink-soft">{t("noPlayersOnBoard")}</p>}
      <BoardView lineup={lineup} kit={teamKit(team)} className="mx-auto max-w-md md:max-w-none" />
    </div>
  );
}
