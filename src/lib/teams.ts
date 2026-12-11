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
};

/** Public team profile, cached. Invalidate with updateTag(`team:${slug}`). */
export async function getTeamBySlug(slug: string): Promise<PublicTeam | null> {
  "use cache";
  cacheTag(`team:${slug}`);
  cacheLife("hours");

  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("teams")
    .select("id, slug, name, short_name, motto, logo_path, primary_color, secondary_color")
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
  };
}
