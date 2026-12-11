import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getTranslations } from "next-intl/server";
import { locales } from "@/i18n/config";
import en from "../../../../messages/en.json";
import vi from "../../../../messages/vi.json";
import { Showcase } from "./showcase";

export const metadata: Metadata = { title: "Styleguide", robots: { index: false } };

const MESSAGES = { vi, en } as const;
// Fixed so the showcase can be prerendered (ages on OriginCard).
const REFERENCE_YEAR = 2026;

/** Hidden page: /[team]/_styleguide — every component, both themes, both languages. */
export default async function StyleguidePage() {
  const t = await getTranslations("styleguide");

  return (
    <div className="space-y-10">
      <header className="space-y-2">
        <p className="label-caps text-bazan">/_styleguide</p>
        <h1 className="font-display text-4xl font-extrabold">{t("title")}</h1>
        <p className="max-w-2xl text-ink-soft">{t("intro")}</p>
      </header>

      {locales.map((locale) => (
        <NextIntlClientProvider key={locale} locale={locale} messages={MESSAGES[locale]}>
          <section lang={locale} className="space-y-4">
            <h2 className="font-numeric text-3xl font-extrabold uppercase tracking-wide">
              {locale === "vi" ? "Tiếng Việt" : "English"}
            </h2>
            <div className="grid gap-6 2xl:grid-cols-2">
              <ThemePanel label={t("lightTheme")} className="light">
                <Showcase referenceYear={REFERENCE_YEAR} />
              </ThemePanel>
              <ThemePanel label={t("espressoTheme")} className="dark">
                <Showcase referenceYear={REFERENCE_YEAR} />
              </ThemePanel>
            </div>
          </section>
        </NextIntlClientProvider>
      ))}
    </div>
  );
}

function ThemePanel({
  label,
  className,
  children,
}: {
  label: string;
  className: string;
  children: React.ReactNode;
}) {
  return (
    <div className={`${className} rounded-3xl border-2 border-border bg-background p-4 text-foreground sm:p-6`}>
      <p className="label-caps mb-6 inline-block rounded-full bg-espresso px-3 py-1 text-cream dark:bg-cream dark:text-espresso">
        {label}
      </p>
      {children}
    </div>
  );
}
