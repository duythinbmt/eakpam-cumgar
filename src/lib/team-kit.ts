import type { KitColors } from "@/lib/lineup-view";

/** Shirt colours for a team: its default kit, else a plain shirt in the team colours. */
export function teamKit(team: { primaryColor: string | null; secondaryColor: string | null; defaultKit?: KitColors | null } | null): KitColors {
  if (team?.defaultKit) return team.defaultKit;
  return {
    primary: team?.primaryColor ?? "#B5452A",
    secondary: team?.secondaryColor ?? "#F4ECDF",
    numberColor: team?.secondaryColor ?? "#FFFDF7",
    pattern: "plain",
  };
}
