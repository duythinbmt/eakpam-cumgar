import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { PageHeader } from "@/components/admin/page-header";
import { Dribbling } from "@/components/states/dribbling";
import { getTeamSettings, listAdmins, listBankAccounts, listKits } from "@/lib/admin-data";
import { requireTeamAdmin } from "@/lib/auth";
import { publicAssetUrl } from "@/lib/supabase/public";
import { AdminManager } from "./admin-manager";
import { BankAccountsManager } from "./bank-accounts-manager";
import { LogoUploader } from "./logo-uploader";
import { TeamSettingsForm } from "./team-settings-form";

export default function SettingsPage({ params }: PageProps<"/admin/[team]/settings">) {
  return (
    <Suspense fallback={<Dribbling />}>
      <Settings params={params} />
    </Suspense>
  );
}

async function Settings({ params }: { params: Promise<{ team: string }> }) {
  const { team: slug } = await params;
  const auth = await requireTeamAdmin(slug);
  if (!auth.ok) return null;
  const [team, kits, admins, accounts, t] = await Promise.all([
    getTeamSettings(auth.team.id),
    listKits(auth.team.id),
    listAdmins(auth.team.id),
    listBankAccounts(auth.team.id),
    getTranslations("settings"),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader title={t("title")} description={t("description")} />
      <LogoUploader
        teamSlug={slug}
        teamId={team.id}
        teamName={team.name}
        logoUrl={publicAssetUrl(team.logo_path)}
        primary={team.primary_color}
        secondary={team.secondary_color}
      />
      <TeamSettingsForm
        teamSlug={slug}
        kits={kits.map((k) => ({ id: k.id, name: k.name }))}
        defaults={{
          name: team.name,
          shortName: team.short_name ?? "",
          motto: team.motto ?? "",
          foundedYear: team.founded_year?.toString() ?? "",
          homeCity: team.home_city ?? "",
          primaryColor: team.primary_color ?? "#B5452A",
          secondaryColor: team.secondary_color ?? "#F4ECDF",
          defaultFieldType: String(team.default_field_type ?? 7) as "5" | "7" | "11",
          defaultKitId: team.default_kit_id ?? "",
          roundingStep: (["1", "1000", "5000", "10000"].includes(String(team.rounding_step))
            ? String(team.rounding_step)
            : "1000") as "1" | "1000" | "5000" | "10000",
        }}
      />
      <BankAccountsManager teamSlug={slug} accounts={accounts} />
      <AdminManager
        teamSlug={slug}
        admins={admins}
        canManage={auth.role === "owner"}
        currentEmail={auth.email}
      />
    </div>
  );
}
