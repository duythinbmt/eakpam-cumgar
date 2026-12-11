"use client";

import { useTranslations } from "next-intl";

/** Turn an error key (from zod or a Server Action) into a translated message. */
export function useErrorText() {
  const t = useTranslations("errors");
  return (key: string | undefined | null) => {
    if (!key) return undefined;
    return t.has(key as never) ? t(key as never) : t("unknown");
  };
}
