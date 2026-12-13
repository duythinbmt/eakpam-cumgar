import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { TeamBankAccount } from "@/lib/bank-accounts";
import { type KitColors, kitColors } from "@/lib/lineup-view";
import { createPublicClient, publicAssetUrl } from "@/lib/supabase/public";

export type PublicTeam = {
  id: string;
  slug: string;
  name: string;
  shortName: string | null;
  motto: string | null;
  logoUrl: string | null;
  primaryColor: string | null;
  secondaryColor: string | null;
  /** Colours of the team's default kit (Settings / Kit Room), if any. */
  defaultKit: KitColors | null;
  /** Receiving accounts for VietQR (public on purpose), default first. Each match picks one. */
  bankAccounts: TeamBankAccount[];
};

/** Public team profile, cached. Invalidate with updateTag(`team:${slug}`). */
export async function getTeamBySlug(slug: string): Promise<PublicTeam | null> {
  "use cache";
  cacheTag(`team:${slug}`);
  cacheLife("hours");

  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("teams")
    .select("id, slug, name, short_name, motto, logo_path, primary_color, secondary_color, bank_accounts(id, label, bin, account_no, account_name, is_default, created_at), kits!teams_default_kit_fk(primary_color, secondary_color, number_color, pattern)")
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw new Error(`Failed to load team: ${error.message}`);
  if (!data) return null;

  return {
    id: data.id,
    slug: data.slug,
    name: data.name,
    shortName: data.short_name,
    motto: data.motto,
    logoUrl: publicAssetUrl(data.logo_path),
    primaryColor: data.primary_color,
    secondaryColor: data.secondary_color,
    defaultKit: kitColors(data.kits),
    bankAccounts: [...data.bank_accounts]
      .sort((a, b) => Number(b.is_default) - Number(a.is_default) || a.created_at.localeCompare(b.created_at))
      .map((a) => ({ id: a.id, label: a.label, bin: a.bin, accountNo: a.account_no, accountName: a.account_name, isDefault: a.is_default })),
  };
}
