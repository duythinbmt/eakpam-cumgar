import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { PageHeader } from "@/components/admin/page-header";
import { Dribbling } from "@/components/states/dribbling";
import { listBillingRows } from "@/lib/admin-data";
import { requireTeamAdmin } from "@/lib/auth";
import { BillingManager } from "./billing-manager";

export default function AdminBillingPage({ params }: PageProps<"/admin/[team]/billing">) {
  return (
    <Suspense fallback={<Dribbling />}>
      <AdminBilling params={params} />
    </Suspense>
  );
}

async function AdminBilling({ params }: { params: Promise<{ team: string }> }) {
  const { team: slug } = await params;
  const auth = await requireTeamAdmin(slug);
  if (!auth.ok) return null;
  const [rows, t] = await Promise.all([listBillingRows(auth.team.id), getTranslations("adminBilling")]);
  return (
    <>
      <PageHeader title={t("title")} description={t("description")} />
      <BillingManager teamSlug={slug} rows={rows} />
    </>
  );
}
