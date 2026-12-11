/**
 * Stats helpers (pure, tested). The database RPCs team_leaderboard and
 * player_profile_stats are the source of truth on the site; computeLeaderboard
 * implements the same rules in TypeScript so the formulas are unit-tested
 * against a hand-computed fixture, and the rest are display helpers.
 */

export type StatsPlayer = { id: string; joinedOn: string; leftOn: string | null; status: "active" | "paused" | "left" };
export type StatsMatch = {
  id: string;
  date: string; // yyyy-MM-dd in team time
  type: "friendly" | "internal" | "tournament";
  goalsFor: number;
  goalsAgainst: number;
  fieldType: 5 | 7 | 11;
  mvpPlayerId: string | null;
  participants: { playerId: string; goals: number }[];
};

export type LeaderRow = {
  playerId: string;
  matchesPlayed: number;
  goals: number;
  goalsPerMatch: number;
  attendancePct: number;
  mvpCount: number;
  wins: number;
  draws: number;
  losses: number;
  hatTricks: number;
};

const round2 = (n: number) => Math.round(n * 100) / 100;

export function inRange(date: string, from?: string | null, to?: string | null) {
  return (!from || date >= from) && (!to || date <= to);
}

/** Same rules as the team_leaderboard RPC (docs/PLAN.md 5.3). */
export function computeLeaderboard(
  players: StatsPlayer[],
  allMatches: StatsMatch[],
  range: { from?: string | null; to?: string | null } = {},
): LeaderRow[] {
  const matches = allMatches.filter((m) => inRange(m.date, range.from, range.to));
  const rows: LeaderRow[] = [];

  for (const p of players) {
    const eligible = matches.filter((m) => m.date >= p.joinedOn && (!p.leftOn || m.date <= p.leftOn));
    const played = matches.filter((m) => m.participants.some((x) => x.playerId === p.id));
    if (played.length === 0 && p.status === "left") continue;

    let goals = 0;
    let hatTricks = 0;
    let wins = 0;
    let draws = 0;
    let losses = 0;
    for (const m of played) {
      const g = m.participants.find((x) => x.playerId === p.id)?.goals ?? 0;
      goals += g;
      if (g >= 3) hatTricks++;
      if (m.type !== "internal") {
        if (m.goalsFor > m.goalsAgainst) wins++;
        else if (m.goalsFor < m.goalsAgainst) losses++;
        else draws++;
      }
    }
    const attended = played.filter((m) => eligible.includes(m)).length;

    rows.push({
      playerId: p.id,
      matchesPlayed: played.length,
      goals,
      goalsPerMatch: played.length ? round2(goals / played.length) : 0,
      attendancePct: eligible.length ? Math.round((100 * attended) / eligible.length) : 0,
      mvpCount: played.filter((m) => m.mvpPlayerId === p.id).length,
      wins,
      draws,
      losses,
      hatTricks,
    });
  }
  return rows;
}

/** Longest run of consecutive appearances with at least one goal. */
export function longestScoringStreak(goalsInOrder: number[]): number {
  let best = 0;
  let run = 0;
  for (const g of goalsInOrder) {
    run = g > 0 ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return best;
}

/** Badge for a single-match tally. */
export function tallyBadge(goals: number): "poker" | "hatTrick" | null {
  if (goals >= 4) return "poker";
  if (goals >= 3) return "hatTrick";
  return null;
}

export type RankTab = "goals" | "appearances" | "attendance" | "efficiency" | "winRate" | "mvp";
export const EFFICIENCY_MIN_MATCHES = 3;
/** Win rate needs at least this many matches with a result (internal ones excluded). */
export const WIN_RATE_MIN_MATCHES = 3;

type Rankable = {
  matchesPlayed: number;
  goals: number;
  goalsPerMatch: number;
  attendancePct: number;
  mvpCount: number;
  name: string;
  wins: number;
  draws: number;
  losses: number;
};

/** Matches with a result (W/D/L), i.e. appearances minus internal matches. */
export function decidedMatches(r: { wins: number; draws: number; losses: number }) {
  return r.wins + r.draws + r.losses;
}

/** Wins / appearances in non-internal matches, as a whole percentage. */
export function winRatePct(r: { wins: number; draws: number; losses: number }) {
  const n = decidedMatches(r);
  return n ? Math.round((100 * r.wins) / n) : 0;
}

/** Sort for each leaderboard tab; "efficiency" needs at least 3 matches. */
export function rankBy<T extends Rankable>(rows: T[], tab: RankTab): T[] {
  const key: Record<RankTab, (r: T) => number> = {
    goals: (r) => r.goals,
    appearances: (r) => r.matchesPlayed,
    attendance: (r) => r.attendancePct,
    efficiency: (r) => r.goalsPerMatch,
    winRate: (r) => winRatePct(r),
    mvp: (r) => r.mvpCount,
  };
  const pool =
    tab === "efficiency"
      ? rows.filter((r) => r.matchesPlayed >= EFFICIENCY_MIN_MATCHES)
      : tab === "winRate"
        ? rows.filter((r) => decidedMatches(r) >= WIN_RATE_MIN_MATCHES)
        : tab === "goals" || tab === "mvp"
        ? rows.filter((r) => key[tab](r) > 0)
        : rows.filter((r) => r.matchesPlayed > 0 || tab === "attendance");
  return [...pool].sort(
    (a, b) =>
      key[tab](b) - key[tab](a) ||
      (tab === "winRate" ? decidedMatches(b) - decidedMatches(a) : 0) ||
      b.goals - a.goals ||
      b.matchesPlayed - a.matchesPlayed ||
      a.name.localeCompare(b.name),
  );
}

/** Competition ranking: ties share a place (1, 2, 2, 4). */
export function places<T>(rows: T[], value: (r: T) => number): number[] {
  return rows.map((r, i) => {
    let place = i + 1;
    for (let j = i - 1; j >= 0 && value(rows[j]) === value(r); j--) place = j + 1;
    return place;
  });
}

/** Fill months without matches between the first and last month with zeros (for charts). */
export function fillMonths(points: { month: string; goals: number; matches: number }[]) {
  if (points.length === 0) return [];
  const byMonth = new Map(points.map((p) => [p.month, p]));
  const [startY, startM] = points[0].month.split("-").map(Number);
  const [endY, endM] = points[points.length - 1].month.split("-").map(Number);
  const out: { month: string; goals: number; matches: number }[] = [];
  for (let y = startY, m = startM; y < endY || (y === endY && m <= endM); m === 12 ? (y++, (m = 1)) : m++) {
    const key = `${y}-${String(m).padStart(2, "0")}`;
    out.push(byMonth.get(key) ?? { month: key, goals: 0, matches: 0 });
  }
  return out;
}
