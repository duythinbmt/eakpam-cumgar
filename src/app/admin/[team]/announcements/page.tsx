import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { PageHeader } from "@/components/admin/page-header";
import { Brewing } from "@/components/states/brewing";
import { listAnnouncements } from "@/lib/admin-data";
import { requireTeamAdmin } from "@/lib/auth";
import { AnnouncementsManager } from "./announcements-manager";

export default function AnnouncementsPage({ params }: PageProps<"/admin/[team]/announcements">) {
  return (
    <Suspense fallback={<Brewing />}>
      <Announcements params={params} />
    </Suspense>
  );
}

async function Announcements({ params }: { params: Promise<{ team: string }> }) {
  const { team: slug } = await params;
  const auth = await requireTeamAdmin(slug);
  if (!auth.ok) return null;
  const [items, t] = await Promise.all([listAnnouncements(auth.team.id), getTranslations("announcements")]);
  return (
    <>
      <PageHeader title={t("title")} description={t("description")} />
      <AnnouncementsManager teamSlug={slug} items={items} />
    </>
  );
}
