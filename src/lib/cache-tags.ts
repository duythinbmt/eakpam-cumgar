/** Cache tags for public data. Admin actions call updateTag() with these. */
export const tags = {
  team: (slug: string) => `team:${slug}`,
  players: (teamId: string) => `players:${teamId}`,
  seasons: (teamId: string) => `seasons:${teamId}`,
  announcements: (teamId: string) => `announcements:${teamId}`,
  matches: (teamId: string) => `matches:${teamId}`,
  lineups: (teamId: string) => `lineups:${teamId}`,
  kits: (teamId: string) => `kits:${teamId}`,
};
