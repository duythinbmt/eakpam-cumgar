"use client";

import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { setLocale } from "@/actions/locale";
import { locales } from "@/i18n/config";
import { cn } from "@/lib/utils";

/** VI / EN segmented switch. Stores the choice in a cookie; URL stays the same. */
export function LanguageSwitcher({ className }: { className?: string }) {
  const t = useTranslations("language");
  const current = useLocale();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <div
      role="group"
      aria-label={t("label")}
      className={cn(
        "inline-flex h-11 items-center rounded-full border-2 border-border bg-card p-1",
        pending && "opacity-60",
        className,
      )}
    >
      {locales.map((locale) => {
        const active = locale === current;
        return (
          <button
            key={locale}
            type="button"
            lang={locale}
            aria-pressed={active}
            aria-label={t(locale)}
            disabled={pending}
            onClick={() => {
              if (active) return;
              startTransition(async () => {
                await setLocale(locale);
                router.refresh();
              });
            }}
            className={cn(
              "h-full min-w-11 rounded-full px-2.5 font-numeric text-sm font-bold uppercase tracking-wider transition-colors",
              active ? "bg-espresso text-cream dark:bg-cream dark:text-espresso" : "text-ink-soft hover:text-ink",
            )}
          >
            {locale}
          </button>
        );
      })}
    </div>
  );
}
