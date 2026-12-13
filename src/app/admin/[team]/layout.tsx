import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { AdminBottomNav, AdminDesktopNav } from "@/components/admin/admin-nav";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { SignOutButton } from "@/components/sign-out-button";
import { Dribbling } from "@/components/states/dribbling";
import { requireTeamAdmin } from "@/lib/auth";

export const metadata = { robots: { index: false } };

export default function AdminTeamLayout({ children, params }: LayoutProps<"/admin/[team]">) {
  return (
    <Suspense fallback={<Dribbling />}>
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

  // Same layout as the public site (sections in the header on desktop, bottom
  // bar on mobile), in espresso + bazan so admin mode is never mistaken for it.
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="sticky top-0 z-30 border-b-4 border-bazan bg-espresso text-cream">
        <div className="mx-auto flex max-w-7xl items-center gap-2 px-3 py-2">
          <Link href={`/admin/${result.team.slug}`} className="min-w-0 flex-1 xl:flex-none">
            <span className="label-caps block text-crema">{t("admin.title")}</span>
            <span className="block truncate font-display text-lg font-extrabold leading-tight">
              {result.team.name}
            </span>
          </Link>
          <div className="hidden flex-1 justify-center xl:flex">
            <AdminDesktopNav team={result.team.slug} />
          </div>
          <div className="dark flex shrink-0 items-center gap-2">
            <LanguageSwitcher className="hidden sm:inline-flex" />
            <ThemeToggle />
            <SignOutButton compact />
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 px-3 py-5 pb-28 xl:pb-10">{children}</main>
      <AdminBottomNav team={result.team.slug} />
    </div>
  );
}
