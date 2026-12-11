import {
  BarChart3,
  CalendarDays,
  Home,
  type LucideIcon,
  Map,
  Shirt,
  Users,
  Wallet,
} from "lucide-react";

export type NavKey = "home" | "matches" | "squad" | "stats" | "dues" | "tactics" | "kits";

export type NavItem = { key: NavKey; segment: string; icon: LucideIcon };

/** Public team navigation, in header order. */
export const NAV_ITEMS: NavItem[] = [
  { key: "home", segment: "", icon: Home },
  { key: "matches", segment: "matches", icon: CalendarDays },
  { key: "squad", segment: "squad", icon: Users },
  { key: "stats", segment: "stats", icon: BarChart3 },
  { key: "dues", segment: "billing", icon: Wallet },
  { key: "tactics", segment: "tactics", icon: Map },
  { key: "kits", segment: "kits", icon: Shirt },
];

/** The 4 items always visible in the mobile bottom bar (5th slot is "More"). */
export const BOTTOM_KEYS: NavKey[] = ["home", "matches", "squad", "dues"];

export function navHref(team: string, segment: string) {
  return segment ? `/${team}/${segment}` : `/${team}`;
}

export function isActive(pathname: string, team: string, segment: string) {
  const href = navHref(team, segment);
  return segment ? pathname === href || pathname.startsWith(`${href}/`) : pathname === href;
}
