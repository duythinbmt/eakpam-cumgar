import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { AdminNav } from "@/components/admin/admin-nav";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { SignOutButton } from "@/components/sign-out-button";
import { Brewing } from "@/components/states/brewing";
import { requireTeamAdmin } from "@/lib/auth";

export const metadata = { robots: { index: false } };

export default function AdminTeamLayout({ children, params }: LayoutProps<"/admin/[team]">) {
  return (
    <Suspense fallback={<Brewing />}>
      <AdminGuard params={params}>{children}</AdminGuard>
    </Suspense>
  );
}

async function AdminGuard({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ team: string }>;
}) {
  const { team } = await params;
  const [result, t] = await Promise.all([requireTeamAdmin(team), getTranslations()]);

  if (!result.ok) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center gap-4 p-6">
        <h1 className="font-display text-2xl font-extrabold">{t("auth.noAccessTitle")}</h1>
        <p className="text-ink-soft">{t("auth.noAccessBody", { email: result.email })}</p>
        <SignOutButton />
      </main>
    );
  }

  // Compact, high-contrast admin chrome with big touch targets.
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="sticky top-0 z-30 border-b-4 border-bazan bg-espresso text-cream">
        <div className="mx-auto flex max-w-3xl items-center gap-2 px-3 py-2">
          <Link href={`/admin/${result.team.slug}`} className="min-w-0 flex-1">
            <span className="label-caps block text-crema">{t("admin.title")}</span>
            <span className="block truncate font-display text-lg font-extrabold leading-tight">
              {result.team.name}
            </span>
          </Link>
          <div className="dark flex items-center gap-2">
            <LanguageSwitcher />
            <ThemeToggle />
            <SignOutButton compact />
          </div>
        </div>
      </header>
      <AdminNav team={result.team.slug} />
      <main className="mx-auto w-full max-w-3xl flex-1 px-3 py-5 pb-24">{children}</main>
    </div>
  );
}
