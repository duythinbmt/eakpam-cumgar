export const locales = ["vi", "en"] as const;
export type AppLocale = (typeof locales)[number];
export const defaultLocale: AppLocale = "vi";
export const LOCALE_COOKIE = "NEXT_LOCALE";
export const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365; // 1 year

export function isLocale(value: unknown): value is AppLocale {
  return typeof value === "string" && (locales as readonly string[]).includes(value);
}
