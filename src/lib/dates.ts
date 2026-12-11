import { enUS, vi } from "date-fns/locale";
import type { AppLocale } from "@/i18n/config";

export const TEAM_TIME_ZONE = "Asia/Ho_Chi_Minh";

export function dateFnsLocale(locale: AppLocale) {
  return locale === "en" ? enUS : vi;
}
