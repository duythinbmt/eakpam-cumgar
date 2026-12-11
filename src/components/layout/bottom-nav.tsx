"use client";

import { LayoutGrid } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { BOTTOM_KEYS, isActive, NAV_ITEMS, navHref } from "@/components/layout/nav-items";
import { PendingHint } from "@/components/layout/pending-hint";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

/** Mobile bottom bar: 4 main destinations + "More" sheet. Thumb-friendly. */
export function BottomNav({ team }: { team: string }) {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const main = NAV_ITEMS.filter((i) => BOTTOM_KEYS.includes(i.key));
  const rest = NAV_ITEMS.filter((i) => !BOTTOM_KEYS.includes(i.key));
  const moreActive = rest.some((i) => isActive(pathname, team, i.segment));

  const itemClass = (active: boolean) =>
    cn(
      "relative flex h-16 flex-col items-center justify-center gap-1 text-xs font-semibold leading-tight transition-colors",
      active ? "text-bazan" : "text-ink-soft",
    );

  return (
    <nav
      aria-label={t("label")}
      className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t-2 border-espresso bg-card/95 backdrop-blur lg:hidden dark:border-crema/40"
    >
      <ul className="grid grid-cols-5">
        {main.map((item) => {
          const active = isActive(pathname, team, item.segment);
          const Icon = item.icon;
          return (
            <li key={item.key}>
              <Link href={navHref(team, item.segment)} aria-current={active ? "page" : undefined} className={itemClass(active)}>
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
              <span>{t("more")}</span>
            </SheetTrigger>
            <SheetContent side="bottom" className="rounded-t-3xl pb-[max(1.5rem,env(safe-area-inset-bottom))]">
              <SheetHeader>
                <SheetTitle>{t("moreTitle")}</SheetTitle>
              </SheetHeader>
              <ul className="grid gap-2 px-4">
                {rest.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(pathname, team, item.segment);
                  return (
                    <li key={item.key}>
                      <Link
                        href={navHref(team, item.segment)}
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
