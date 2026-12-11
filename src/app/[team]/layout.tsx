import { notFound } from "next/navigation";
import { BottomNav } from "@/components/layout/bottom-nav";
import { PublicHeader } from "@/components/layout/public-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { getTeamBySlug } from "@/lib/teams";

export default async function TeamLayout({ children, params }: LayoutProps<"/[team]">) {
  const { team: slug } = await params;
  const team = await getTeamBySlug(slug);
  if (!team) notFound();

  return (
    <div className="flex min-h-dvh flex-col">
      <PublicHeader team={team} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-28 lg:pb-10">{children}</main>
      <SiteFooter teamName={team.name} />
      <BottomNav team={team.slug} />
    </div>
  );
}
