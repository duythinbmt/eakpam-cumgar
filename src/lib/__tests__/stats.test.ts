import { describe, expect, it } from "vitest";
import {
  computeLeaderboard,
  fillMonths,
  longestScoringStreak,
  places,
  rankBy,
  type StatsMatch,
  type StatsPlayer,
  tallyBadge,
  decidedMatches,
  winRatePct,
} from "@/lib/stats";

/**
 * Same data as supabase/seeds/demo-12-matches.sql. Expected numbers below
 * were computed by hand (and match the team_leaderboard RPC on that seed).
 */
const P = { ung: "p1", bhin: "p2", hen: "p3", dak: "p4", buon: "p5", tam: "p6" };
const players: StatsPlayer[] = [
  { id: P.ung, joinedOn: "2025-01-01", leftOn: null, status: "active" },
  { id: P.bhin, joinedOn: "2025-01-01", leftOn: null, status: "active" },
  { id: P.hen, joinedOn: "2026-06-01", leftOn: null, status: "active" },
  { id: P.dak, joinedOn: "2025-01-01", leftOn: "2026-08-31", status: "left" },
  { id: P.buon, joinedOn: "2025-01-01", leftOn: null, status: "active" },
  { id: P.tam, joinedOn: "2025-01-01", leftOn: null, status: "active" },
];
const m = (
  n: number,
  type: StatsMatch["type"],
  fieldType: StatsMatch["fieldType"],
  goalsFor: number,
  goalsAgainst: number,
  people: [string, number][],
  mvpPlayerId: string | null = null,
): StatsMatch => ({
  id: `m${n}`,
  date: `2026-${String(n).padStart(2, "0")}-07`,
  type,
  fieldType,
  goalsFor,
  goalsAgainst,
  mvpPlayerId,
  participants: people.map(([playerId, goals]) => ({ playerId, goals })),
});
const matches: StatsMatch[] = [
  m(1, "friendly", 7, 3, 1, [[P.ung, 2], [P.bhin, 0], [P.dak, 1], [P.buon, 0], [P.tam, 0]], P.ung),
  m(2, "friendly", 7, 2, 2, [[P.ung, 1], [P.bhin, 0], [P.dak, 1], [P.buon, 0]]),
  m(3, "tournament", 11, 0, 1, [[P.ung, 0], [P.bhin, 0], [P.dak, 0], [P.buon, 0], [P.tam, 0]]),
  m(4, "internal", 5, 4, 3, [[P.ung, 3], [P.bhin, 0], [P.dak, 2], [P.buon, 1], [P.tam, 1]], P.ung),
  m(5, "friendly", 7, 5, 0, [[P.ung, 4], [P.bhin, 0], [P.buon, 1]], P.ung),
  m(6, "friendly", 7, 1, 1, [[P.bhin, 0], [P.hen, 1], [P.dak, 0], [P.buon, 0], [P.tam, 0]]),
  m(7, "friendly", 7, 2, 0, [[P.ung, 1], [P.bhin, 0], [P.hen, 1], [P.tam, 0]]),
  m(8, "friendly", 5, 0, 2, [[P.ung, 0], [P.bhin, 0], [P.hen, 0], [P.dak, 0], [P.buon, 0]]),
  m(9, "friendly", 7, 3, 2, [[P.ung, 1], [P.bhin, 0], [P.hen, 2], [P.buon, 0]], P.hen),
  m(10, "internal", 7, 2, 2, [[P.ung, 1], [P.hen, 1], [P.buon, 0], [P.tam, 0]]),
  m(11, "friendly", 7, 1, 0, [[P.bhin, 0], [P.hen, 1], [P.tam, 0]]),
  m(12, "tournament", 11, 2, 3, [[P.ung, 2], [P.bhin, 0], [P.hen, 0], [P.buon, 0], [P.tam, 0]]),
];

const byId = (rows: ReturnType<typeof computeLeaderboard>) => Object.fromEntries(rows.map((r) => [r.playerId, r]));

describe("computeLeaderboard (hand-computed fixture)", () => {
  const rows = byId(computeLeaderboard(players, matches));

  it("Ưng: 10 matches, 15 goals, 83% attendance, W/D/L without internal matches", () => {
    expect(rows[P.ung]).toEqual({
      playerId: P.ung,
      matchesPlayed: 10,
      goals: 15,
      goalsPerMatch: 1.5,
      attendancePct: 83, // 10 of 12
      mvpCount: 3,
      wins: 4,
      draws: 1,
      losses: 3, // M4 and M10 are internal
      hatTricks: 2, // 3 goals in M4, 4 in M5
    });
  });

  it("Hen joined in June: attendance only counts matches since joining", () => {
    expect(rows[P.hen]).toMatchObject({ matchesPlayed: 7, goals: 6, goalsPerMatch: 0.86, attendancePct: 100, wins: 3, draws: 1, losses: 2, mvpCount: 1 });
  });

  it("Đắk left in August: only matches before leaving are eligible", () => {
    expect(rows[P.dak]).toMatchObject({ matchesPlayed: 6, goals: 4, attendancePct: 75, wins: 1, draws: 2, losses: 2 });
  });

  it("other players", () => {
    expect(rows[P.bhin]).toMatchObject({ matchesPlayed: 11, attendancePct: 92, wins: 5, draws: 2, losses: 3 });
    expect(rows[P.buon]).toMatchObject({ matchesPlayed: 10, goals: 2, attendancePct: 83 });
    expect(rows[P.tam]).toMatchObject({ matchesPlayed: 8, goals: 1, attendancePct: 67, goalsPerMatch: 0.13 });
  });

  it("date range: second half of 2026", () => {
    const half = byId(computeLeaderboard(players, matches, { from: "2026-07-01", to: "2026-12-31" }));
    expect(half[P.ung]).toMatchObject({ matchesPlayed: 5, goals: 5, attendancePct: 83 });
    expect(half[P.dak]).toMatchObject({ matchesPlayed: 1, attendancePct: 50 }); // M7, M8 eligible; played M8
  });

  it("drops players who left and never played in the range", () => {
    const late = computeLeaderboard(players, matches, { from: "2026-09-01" });
    expect(late.find((r) => r.playerId === P.dak)).toBeUndefined();
  });
});

describe("display helpers", () => {
  it("longest scoring streak", () => {
    // Ưng in date order: 2,1,0,3,4,1,0,1,1,2 -> 3
    expect(longestScoringStreak([2, 1, 0, 3, 4, 1, 0, 1, 1, 2])).toBe(3);
    expect(longestScoringStreak([])).toBe(0);
    expect(longestScoringStreak([0, 0])).toBe(0);
  });

  it("hat-trick / poker badges", () => {
    expect(tallyBadge(2)).toBeNull();
    expect(tallyBadge(3)).toBe("hatTrick");
    expect(tallyBadge(4)).toBe("poker");
    expect(tallyBadge(6)).toBe("poker");
  });

  it("ranks tabs; efficiency needs at least 3 matches", () => {
    const rows = [
      { name: "A", matchesPlayed: 2, goals: 4, goalsPerMatch: 2, attendancePct: 50, mvpCount: 0, wins: 2, draws: 0, losses: 0 },
      { name: "B", matchesPlayed: 10, goals: 15, goalsPerMatch: 1.5, attendancePct: 83, mvpCount: 3, wins: 4, draws: 1, losses: 3 },
      { name: "C", matchesPlayed: 7, goals: 6, goalsPerMatch: 0.86, attendancePct: 100, mvpCount: 1, wins: 3, draws: 1, losses: 2 },
    ];
    expect(rankBy(rows, "efficiency").map((r) => r.name)).toEqual(["B", "C"]);
    expect(rankBy(rows, "goals").map((r) => r.name)).toEqual(["B", "C", "A"]);
    expect(rankBy(rows, "attendance").map((r) => r.name)).toEqual(["C", "B", "A"]);
    expect(rankBy(rows, "mvp").map((r) => r.name)).toEqual(["B", "C"]);
    // Win rate: A (2/2) has too few decided matches; C 3/6 = 50% ties B 4/8 = 50%, more matches first.
    expect(rankBy(rows, "winRate").map((r) => r.name)).toEqual(["B", "C"]);
  });

  it("win rate ignores internal matches (fixture)", () => {
    const rows = byId(computeLeaderboard(players, matches));
    // Ưng: 10 appearances, 2 internal -> 4 wins / 8 = 50%
    expect(winRatePct(rows[P.ung])).toBe(50);
    expect(decidedMatches(rows[P.ung])).toBe(8);
    // Bhin: 5 / 10 = 50%; Hen: 3 / 6 = 50%; Đắk: 1 / 5 = 20%
    expect(winRatePct(rows[P.dak])).toBe(20);
    expect(winRatePct({ wins: 0, draws: 0, losses: 0 })).toBe(0);
  });

  it("shared places for ties", () => {
    expect(places([5, 3, 3, 1], (v) => v)).toEqual([1, 2, 2, 4]);
  });

  it("fills empty months for the chart", () => {
    expect(fillMonths([{ month: "2025-11", goals: 1, matches: 1 }, { month: "2026-02", goals: 2, matches: 1 }])).toEqual([
      { month: "2025-11", goals: 1, matches: 1 },
      { month: "2025-12", goals: 0, matches: 0 },
      { month: "2026-01", goals: 0, matches: 0 },
      { month: "2026-02", goals: 2, matches: 1 },
    ]);
  });
});

import { parsePeriod, periodArgs, periodParam } from "@/lib/period";

describe("period filter", () => {
  it("parses and serialises the URL value", () => {
    expect(parsePeriod(undefined)).toEqual({ kind: "all" });
    expect(parsePeriod("y2026")).toEqual({ kind: "year", year: 2026 });
    const id = "0b1c2d3e-4f50-4a61-8b72-93a4b5c6d7e8";
    expect(parsePeriod(`s${id}`)).toEqual({ kind: "season", seasonId: id });
    expect(parsePeriod("s-not-a-uuid")).toEqual({ kind: "all" });
    expect(periodParam({ kind: "year", year: 2025 })).toBe("y2025");
  });
  it("maps to RPC arguments", () => {
    expect(periodArgs({ kind: "year", year: 2026 })).toEqual({ p_from: "2026-01-01", p_to: "2026-12-31" });
    expect(periodArgs({ kind: "season", seasonId: "x" })).toEqual({ p_season: "x" });
    expect(periodArgs({ kind: "all" })).toEqual({});
  });
});
