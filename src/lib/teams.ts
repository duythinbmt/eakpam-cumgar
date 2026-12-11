import "server-only";
import { cacheLife, cacheTag } from "next/cache";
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
  /** Team's receiving account for VietQR (public on purpose). */
  bank: { bin: string | null; accountNo: string | null; accountName: string | null };
};

/** Public team profile, cached. Invalidate with updateTag(`team:${slug}`). */
export async function getTeamBySlug(slug: string): Promise<PublicTeam | null> {
  "use cache";
  cacheTag(`team:${slug}`);
  cacheLife("hours");

  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("teams")
    .select("id, slug, name, short_name, motto, logo_path, primary_color, secondary_color, bank_bin, bank_account_no, bank_account_name, kits!teams_default_kit_fk(primary_color, secondary_color, number_color, pattern)")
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
    bank: { bin: data.bank_bin, accountNo: data.bank_account_no, accountName: data.bank_account_name },
  };
}
