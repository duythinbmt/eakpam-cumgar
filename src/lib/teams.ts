import "server-only";
import { cacheLife, cacheTag } from "next/cache";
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
    .select("id, slug, name, short_name, motto, logo_path, primary_color, secondary_color, bank_bin, bank_account_no, bank_account_name")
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
    bank: { bin: data.bank_bin, accountNo: data.bank_account_no, accountName: data.bank_account_name },
  };
}
