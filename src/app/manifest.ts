import type { MetadataRoute } from "next";
import { DEFAULT_TEAM_SLUG } from "@/lib/env";
import { getTeamBySlug } from "@/lib/teams";

/** PWA manifest: installs the default team's public site on the home screen. */
export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const team = await getTeamBySlug(DEFAULT_TEAM_SLUG).catch(() => null);
  const name = team?.name ?? "FC Ea Kpam";
  return {
    name,
    short_name: team?.shortName || name.replace(/^FC\s+/i, ""),
    description: "Đội bóng phong trào Ea Kpam · Cư M'gar · Đắk Lắk",
    lang: "vi",
    start_url: `/${DEFAULT_TEAM_SLUG}`,
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    theme_color: "#24160f",
    background_color: "#f4ecdf",
    categories: ["sports"],
    icons: [
      { src: "/icon/192", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon/512", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/pwa/maskable", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
