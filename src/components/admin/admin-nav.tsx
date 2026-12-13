"use client";

import {
  CalendarRange,
  Home,
  LayoutGrid,
  type LucideIcon,
  Map,
  Megaphone,
  Settings,
  Shirt,
  Users,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { PendingHint } from "@/components/layout/pending-hint";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

type AdminNavKey = "dashboard" | "billing" | "players" | "tactics" | "kits" | "announcements" | "seasons" | "settings";

/** Admin sections, in header order. */
const ITEMS: { key: AdminNavKey; segment: string; icon: LucideIcon }[] = [
  { key: "dashboard", segment: "", icon: Home },
  { key: "billing", segment: "billing", icon: Wallet },
  { key: "players", segment: "players", icon: Users },
  { key: "tactics", segment: "tactics", icon: Map },
  { key: "kits", segment: "kits", icon: Shirt },
  { key: "announcements", segment: "announcements", icon: Megaphone },
  { key: "seasons", segment: "seasons", icon: CalendarRange },
  { key: "settings", segment: "settings", icon: Settings },
];

/** The 4 sections always in the mobile bottom bar (5th slot is "More"). */
const BOTTOM_KEYS: AdminNavKey[] = ["dashboard", "billing", "players", "tactics"];

function hrefOf(team: string, segment: string) {
  return segment ? `/admin/${team}/${segment}` : `/admin/${team}`;
}

function isActive(pathname: string, team: string, segment: string) {
  const href = hrefOf(team, segment);
  return segment ? pathname === href || pathname.startsWith(`${href}/`) : pathname === href;
}

/**
 * Desktop: the sections inside the espresso admin header (xl and up; 8 sections
 * plus the header controls do not fit at lg).
 */
export function AdminDesktopNav({ team }: { team: string }) {
  const t = useTranslations("adminNav");
  const pathname = usePathname();

  return (
    <nav aria-label={t("label")} className="hidden xl:block">
      <ul className="flex items-center gap-0.5">
        {ITEMS.map((item) => {
          const active = isActive(pathname, team, item.segment);
          return (
            <li key={item.key}>
              <Link
                href={hrefOf(team, item.segment)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative inline-flex h-11 items-center whitespace-nowrap rounded-full px-3 text-sm font-semibold transition-colors",
                  active ? "bg-cream text-espresso" : "text-cream/75 hover:bg-cream/10 hover:text-cream",
                )}
              >
                {t(item.key)}
                <PendingHint className="inset-x-3 bottom-0.5" />
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/**
 * Mobile/tablet bottom bar: 4 main sections + "More" sheet, like the public
 * site. Hidden on screens that have their own bottom action bar (marked
 * data-action-bar, see globals.css), so their Save button keeps the thumb spot.
 */
export function AdminBottomNav({ team }: { team: string }) {
  const t = useTranslations("adminNav");
  const tNav = useTranslations("nav");
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const main = ITEMS.filter((i) => BOTTOM_KEYS.includes(i.key));
  const rest = ITEMS.filter((i) => !BOTTOM_KEYS.includes(i.key));
  const moreActive = rest.some((i) => isActive(pathname, team, i.segment));

  const itemClass = (active: boolean) =>
    cn(
      "relative flex h-16 flex-col items-center justify-center gap-1 text-xs font-semibold leading-tight transition-colors",
      active ? "text-bazan" : "text-ink-soft",
    );

  return (
    <nav
      aria-label={t("label")}
      className="admin-bottom-nav pb-safe fixed inset-x-0 bottom-0 z-40 border-t-2 border-espresso bg-card/95 backdrop-blur xl:hidden dark:border-crema/40"
    >
      <ul className="grid grid-cols-5">
        {main.map((item) => {
          const active = isActive(pathname, team, item.segment);
          const Icon = item.icon;
          return (
            <li key={item.key}>
              <Link href={hrefOf(team, item.segment)} aria-current={active ? "page" : undefined} className={itemClass(active)}>
                <Icon className={cn("size-6", active && "stroke-[2.5]")} aria-hidden="true" />
                <span className="max-w-full truncate px-1">{t(item.key)}</span>
                <PendingHint />
              </Link>
            </li>
          );
        })}
        <li>
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger className={cn(itemClass(moreActive), "w-full")}>
              <LayoutGrid className="size-6" aria-hidden="true" />
              <span>{tNav("more")}</span>
            </SheetTrigger>
            <SheetContent side="bottom" className="rounded-t-3xl pb-[max(1.5rem,env(safe-area-inset-bottom))]">
              <SheetHeader>
                <SheetTitle>{tNav("moreTitle")}</SheetTitle>
              </SheetHeader>
              <ul className="grid gap-2 px-4">
                {rest.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(pathname, team, item.segment);
                  return (
                    <li key={item.key}>
                      <Link
                        href={hrefOf(team, item.segment)}
                        onClick={() => setOpen(false)}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "relative flex h-14 items-center gap-3 rounded-2xl border-2 px-4 text-base font-semibold",
                          active ? "border-bazan text-bazan" : "border-border",
                        )}
                      >
                        <Icon className="size-5" aria-hidden="true" />
                        {t(item.key)}
                        <PendingHint />
                      </Link>
                    </li>
                  );
                })}
              </ul>
              <div className="flex items-center justify-between gap-3 px-4 pt-2">
                <LanguageSwitcher />
                <ThemeToggle />
              </div>
            </SheetContent>
          </Sheet>
        </li>
      </ul>
    </nav>
  );
}
