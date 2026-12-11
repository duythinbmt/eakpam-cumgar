import "server-only";
import { TZDate } from "@date-fns/tz";
import { format } from "date-fns";
import { getTranslations } from "next-intl/server";
import { dateFnsLocale, TEAM_TIME_ZONE } from "@/lib/dates";
import { SITE_URL } from "@/lib/env";
import { getTeamBySlug } from "@/lib/teams";
import { C } from "./colors";
import { imageDataUri, ogLocale, siteHost } from "./parts";

/** Team, translations (from ?lang=vi|en), frame props and date formatting for one share image. */
export async function ogContext(slug: string, lang: string | null) {
  const team = await getTeamBySlug(slug);
  if (!team) return null;
  const locale = ogLocale(lang);
  const [t, logo] = await Promise.all([getTranslations({ locale }), imageDataUri(team.logoUrl)]);
  return {
    team,
    locale,
    t,
    frame: {
      team: { name: team.name, logo, primary: team.primaryColor ?? C.bazan, secondary: team.secondaryColor ?? C.cream },
      tagline: t("brand.tagline"),
      footer: t("brand.footer"),
      site: siteHost(SITE_URL),
    },
    /** e.g. "Thứ Năm, 11/12/2026 · 19:00" in team time. */
    date: (iso: string, pattern = "EEEE, dd/MM/yyyy · HH:mm") => {
      const text = format(new TZDate(iso, TEAM_TIME_ZONE), pattern, { locale: dateFnsLocale(locale) });
      return text.charAt(0).toUpperCase() + text.slice(1);
    },
  };
}

export const notFoundImage = () => new Response("Not found", { status: 404 });
