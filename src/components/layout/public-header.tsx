import Link from "next/link";
import { useTranslations } from "next-intl";
import { ThoCamBand } from "@/components/brand/tho-cam-band";
import { DesktopNav } from "@/components/layout/desktop-nav";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { TeamCrest } from "@/components/layout/team-crest";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import type { PublicTeam } from "@/lib/teams";

export function PublicHeader({ team }: { team: PublicTeam }) {
  const t = useTranslations("brand");
  return (
    <header className="sticky top-0 z-30 bg-background/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-2.5">
        <Link href={`/${team.slug}`} className="flex min-w-0 flex-1 items-center gap-3 lg:flex-none">
          <TeamCrest
            name={team.name}
            logoUrl={team.logoUrl}
            primary={team.primaryColor}
            secondary={team.secondaryColor}
            className="h-11 shrink-0"
          />
          <span className="min-w-0">
            <span className="block truncate font-display text-lg font-extrabold leading-tight sm:text-xl">
              {team.name}
            </span>
            <span className="label-caps block truncate text-ink-soft lg:hidden xl:block">{team.motto || t("tagline")}</span>
          </span>
        </Link>
        <div className="hidden flex-1 justify-center lg:flex">
          <DesktopNav team={team.slug} />
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <LanguageSwitcher className="hidden sm:inline-flex" />
          <ThemeToggle />
        </div>
      </div>
      <ThoCamBand height={10} />
    </header>
  );
}
