import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { PageHeader } from "@/components/admin/page-header";
import { Dribbling } from "@/components/states/dribbling";
import { getTeamSettings, listKitsForAdmin } from "@/lib/admin-data";
import { requireTeamAdmin } from "@/lib/auth";
import { publicAssetUrl } from "@/lib/supabase/public";
import { KitsManager } from "./kits-manager";

export default function KitsAdminPage({ params }: PageProps<"/admin/[team]/kits">) {
  return (
    <Suspense fallback={<Dribbling />}>
      <Kits params={params} />
    </Suspense>
  );
}

async function Kits({ params }: { params: Promise<{ team: string }> }) {
  const { team: slug } = await params;
  const auth = await requireTeamAdmin(slug);
  if (!auth.ok) return null;
  const [kits, settings, t] = await Promise.all([listKitsForAdmin(auth.team.id), getTeamSettings(auth.team.id), getTranslations("kits")]);
  return (
    <>
      <PageHeader title={t("title")} description={t("adminDescription")} />
      <KitsManager
        teamSlug={slug}
        teamId={auth.team.id}
        teamLabel={settings.short_name || settings.name}
        defaultKitId={settings.default_kit_id}
        kits={kits.map((k) => ({ ...k, imageUrl: publicAssetUrl(k.image_path) }))}
      />
    </>
  );
}
