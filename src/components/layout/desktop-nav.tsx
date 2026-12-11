"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { isActive, NAV_ITEMS, navHref } from "@/components/layout/nav-items";
import { PendingHint } from "@/components/layout/pending-hint";
import { cn } from "@/lib/utils";

export function DesktopNav({ team }: { team: string }) {
  const t = useTranslations("nav");
  const pathname = usePathname();

  return (
    <nav aria-label={t("label")} className="hidden lg:block">
      <ul className="flex items-center gap-0.5">
        {NAV_ITEMS.map((item) => {
          const active = isActive(pathname, team, item.segment);
          return (
            <li key={item.key}>
              <Link
                href={navHref(team, item.segment)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative inline-flex h-11 items-center whitespace-nowrap rounded-full px-3 text-sm font-semibold transition-colors",
                  active ? "bg-espresso text-cream dark:bg-cream dark:text-espresso" : "text-ink-soft hover:bg-accent hover:text-ink",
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
