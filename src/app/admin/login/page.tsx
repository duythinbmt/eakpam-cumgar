import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { ElephantMascot } from "@/components/brand/elephant-mascot";
import { ThoCamBand } from "@/components/brand/tho-cam-band";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { GoogleSignIn } from "./google-sign-in";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth");
  return { title: t("loginTitle"), robots: { index: false } };
}

export default async function AdminLoginPage() {
  const t = await getTranslations("auth");
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center gap-6 p-6">
      <div className="flex justify-end">
        <LanguageSwitcher />
      </div>
      <div className="overflow-hidden rounded-2xl border-2 border-espresso bg-card shadow-[6px_6px_0_0_var(--color-espresso)] dark:border-crema/40 dark:shadow-none">
        <ThoCamBand height={12} />
        <div className="space-y-6 p-6">
          <ElephantMascot pose="waiting" className="mx-auto w-32" />
          <div className="space-y-1 text-center">
            <h1 className="font-display text-2xl font-extrabold">{t("loginTitle")}</h1>
            <p className="text-sm text-ink-soft">{t("loginSubtitle")}</p>
          </div>
          <Suspense fallback={null}>
            <GoogleSignIn />
          </Suspense>
        </div>
      </div>
    </main>
  );
}
