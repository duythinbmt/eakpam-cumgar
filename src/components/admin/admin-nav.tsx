"use client";

import { CalendarRange, LayoutDashboard, Map, Megaphone, Settings, Shirt, Users, Wallet } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

const ITEMS = [
  { key: "dashboard", segment: "", icon: LayoutDashboard },
  { key: "billing", segment: "billing", icon: Wallet },
  { key: "players", segment: "players", icon: Users },
  { key: "tactics", segment: "tactics", icon: Map },
  { key: "kits", segment: "kits", icon: Shirt },
  { key: "announcements", segment: "announcements", icon: Megaphone },
  { key: "seasons", segment: "seasons", icon: CalendarRange },
  { key: "settings", segment: "settings", icon: Settings },
] as const;

/** Admin sections as big, scrollable chips (thumb friendly). */
export function AdminNav({ team }: { team: string }) {
  const t = useTranslations("adminNav");
  const pathname = usePathname();

  return (
    <nav aria-label={t("label")} className="border-b-2 border-border bg-card">
      <ul className="mx-auto flex max-w-3xl gap-2 overflow-x-auto px-3 py-2">
        {ITEMS.map(({ key, segment, icon: Icon }) => {
          const href = segment ? `/admin/${team}/${segment}` : `/admin/${team}`;
          const active = segment ? pathname.startsWith(href) : pathname === href;
          return (
            <li key={key} className="shrink-0">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex h-11 items-center gap-2 rounded-full border-2 px-4 text-sm font-semibold",
                  active ? "border-espresso bg-espresso text-cream dark:border-cream dark:bg-cream dark:text-espresso" : "border-border",
                )}
              >
                <Icon className="size-4" aria-hidden="true" />
                {t(key)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
