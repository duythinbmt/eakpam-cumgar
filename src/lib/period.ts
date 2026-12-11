/**
 * Time filter shared by /stats and player profiles, stored in the URL:
 *   ?period=all | ?period=y2026 | ?period=s<season uuid>
 */
export type Period = { kind: "all" } | { kind: "year"; year: number } | { kind: "season"; seasonId: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function parsePeriod(raw: string | string[] | undefined): Period {
  const v = Array.isArray(raw) ? raw[0] : raw;
  if (v && /^y\d{4}$/.test(v)) return { kind: "year", year: Number(v.slice(1)) };
  if (v && v.startsWith("s") && UUID.test(v.slice(1))) return { kind: "season", seasonId: v.slice(1) };
  return { kind: "all" };
}

export function periodParam(p: Period): string {
  return p.kind === "year" ? `y${p.year}` : p.kind === "season" ? `s${p.seasonId}` : "all";
}

/** Arguments for team_leaderboard / player_profile_stats. */
export function periodArgs(p: Period): { p_from?: string; p_to?: string; p_season?: string } {
  if (p.kind === "year") return { p_from: `${p.year}-01-01`, p_to: `${p.year}-12-31` };
  if (p.kind === "season") return { p_season: p.seasonId };
  return {};
}
