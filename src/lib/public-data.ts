import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { tags } from "@/lib/cache-tags";
import { createPublicClient, publicAssetUrl } from "@/lib/supabase/public";

/**
 * Public, cached reads (anonymous client, RLS for anon). Admin actions
 * refresh them with updateTag(tags.*).
 */

export type SquadPlayer = {
  id: string;
  fullName: string;
  displayName: string | null;
  number: number | null;
  birthYear: number | null;
  origin: string | null;
  position: "GK" | "DF" | "MF" | "FW" | null;
  foot: "right" | "left" | "both" | null;
  status: "active" | "paused" | "left";
  avatarUrl: string | null;
  stats: { matches: number; goals: number; attendancePct: number };
};

export async function getSquad(teamId: string): Promise<SquadPlayer[]> {
  "use cache";
  cacheTag(tags.players(teamId), tags.matches(teamId));
  cacheLife("hours");

  const supabase = createPublicClient();
  const [{ data: players, error }, { data: board }] = await Promise.all([
    supabase
      .from("players")
      .select("id, full_name, display_name, jersey_number, birth_year, origin, position, preferred_foot, status, avatar_path")
      .eq("team_id", teamId)
      .order("jersey_number", { ascending: true, nullsFirst: false })
      .order("full_name"),
    supabase.rpc("team_leaderboard", { p_team: teamId }),
  ]);
  if (error) throw new Error(`Failed to load squad: ${error.message}`);
  const stats = new Map((board ?? []).map((r) => [r.player_id, r]));

  return players.map((p) => {
    const s = stats.get(p.id);
    return {
      id: p.id,
      fullName: p.full_name,
      displayName: p.display_name,
      number: p.jersey_number,
      birthYear: p.birth_year,
      origin: p.origin,
      position: p.position,
      foot: p.preferred_foot,
      status: p.status,
      avatarUrl: publicAssetUrl(p.avatar_path),
      stats: { matches: s?.matches_played ?? 0, goals: s?.goals ?? 0, attendancePct: s?.attendance_pct ?? 0 },
    };
  });
}

export type PublicKit = {
  id: string;
  name: string;
  kind: "home" | "away" | "training" | "tournament" | "other";
  seasonLabel: string | null;
  colors: { primary: string; secondary: string; numberColor: string; pattern: "plain" | "stripes" | "hoops" | "halves" | "sash" };
  imageUrl: string | null;
  description: string | null;
};

export async function getKits(teamId: string): Promise<PublicKit[]> {
  "use cache";
  cacheTag(tags.kits(teamId));
  cacheLife("hours");

  const { data, error } = await createPublicClient()
    .from("kits")
    .select("id, name, kind, season_label, primary_color, secondary_color, number_color, pattern, image_path, description")
    .eq("team_id", teamId)
    .order("sort_order")
    .order("created_at");
  if (error) throw new Error(`Failed to load kits: ${error.message}`);
  return data.map((k) => ({
    id: k.id,
    name: k.name,
    kind: k.kind,
    seasonLabel: k.season_label,
    colors: { primary: k.primary_color, secondary: k.secondary_color, numberColor: k.number_color, pattern: k.pattern },
    imageUrl: publicAssetUrl(k.image_path),
    description: k.description,
  }));
}

export async function getPinnedAnnouncements(teamId: string) {
  "use cache";
  cacheTag(tags.announcements(teamId));
  cacheLife("hours");

  const { data, error } = await createPublicClient()
    .from("announcements")
    .select("id, title, body, created_at")
    .eq("team_id", teamId)
    .eq("is_pinned", true)
    .order("created_at", { ascending: false })
    .limit(3);
  if (error) throw new Error(`Failed to load announcements: ${error.message}`);
  return data;
}

export async function getRecentMatches(teamId: string, limit = 5) {
  "use cache";
  cacheTag(tags.matches(teamId));
  cacheLife("hours");

  const { data, error } = await createPublicClient()
    .from("matches")
    .select("id, played_at, type, opponent_name, side_a_name, side_b_name, goals_for, goals_against, field_type, venue")
    .eq("team_id", teamId)
    .eq("status", "final")
    .order("played_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(`Failed to load recent matches: ${error.message}`);
  return data ?? [];
}

/** Current year in the team's time zone, refreshed daily (used for ages). */
export async function getReferenceYear() {
  "use cache";
  cacheLife("days");
  return Number(
    new Intl.DateTimeFormat("en", { year: "numeric", timeZone: "Asia/Ho_Chi_Minh" }).format(new Date()),
  );
}

export type PublicMatch = NonNullable<Awaited<ReturnType<typeof getPublicMatch>>>;

/** One final match with its participants (public). */
export async function getPublicMatch(teamId: string, matchId: string) {
  "use cache";
  cacheTag(tags.matches(teamId));
  cacheLife("hours");

  const { data, error } = await createPublicClient()
    .from("matches")
    .select(
      "id, played_at, type, opponent_name, side_a_name, side_b_name, venue, field_type, goals_for, goals_against, opponent_own_goals, total_cost, cost_breakdown, mvp_participant_id, note, bank_account_id, kits(name, primary_color, secondary_color, number_color, pattern), match_participants!match_participants_match_id_fkey(id, player_id, guest_name, side, goals, amount_due, is_paid, jersey_number, players(full_name, display_name, jersey_number))",
    )
    .eq("team_id", teamId)
    .eq("id", matchId)
    .eq("status", "final")
    .maybeSingle();
  if (error) throw new Error(`Failed to load match: ${error.message}`);
  return data;
}

export type MatchListItem = Awaited<ReturnType<typeof getMatchList>>[number];

/** All final matches (light columns) for the Match Center; filtered/paged on the server. */
export async function getMatchList(teamId: string) {
  "use cache";
  cacheTag(tags.matches(teamId));
  cacheLife("hours");

  const { data, error } = await createPublicClient()
    .from("matches")
    .select(
      "id, played_at, type, opponent_name, side_a_name, side_b_name, field_type, goals_for, goals_against, season_id, match_participants!match_participants_match_id_fkey(count)",
    )
    .eq("team_id", teamId)
    .eq("status", "final")
    .order("played_at", { ascending: false });
  if (error) throw new Error(`Failed to load matches: ${error.message}`);
  return data.map(({ match_participants, ...m }) => ({ ...m, attendance: match_participants?.[0]?.count ?? 0 }));
}

export async function getSeasons(teamId: string) {
  "use cache";
  cacheTag(tags.seasons(teamId));
  cacheLife("hours");

  const { data, error } = await createPublicClient()
    .from("seasons")
    .select("id, name, starts_on, ends_on")
    .eq("team_id", teamId)
    .order("starts_on", { ascending: false });
  if (error) throw new Error(`Failed to load seasons: ${error.message}`);
  return data;
}

export type BillingLine = {
  participantId: string;
  matchId: string;
  playedAt: string;
  label: string; // opponent or "A – B"
  internal: boolean;
  amount: number;
  isPaid: boolean;
  /** The match's receiving account (null = team default). */
  bankAccountId: string | null;
};

export type BillingPerson = {
  key: string; // player id or "guest:<name>"
  playerId: string | null;
  name: string;
  number: number | null;
  isGuest: boolean;
  matches: number;
  totalDue: number;
  totalPaid: number;
  outstanding: number;
  lines: BillingLine[];
};

/** Team dues: team_billing RPC + per-match lines for the expandable rows. */
export async function getBilling(teamId: string) {
  "use cache";
  cacheTag(tags.matches(teamId), tags.players(teamId));
  cacheLife("hours");

  const supabase = createPublicClient();
  const [summary, lines] = await Promise.all([
    supabase.rpc("team_billing", { p_team: teamId }),
    supabase
      .from("match_participants")
      .select("id, player_id, guest_name, amount_due, is_paid, matches!match_participants_match_id_fkey!inner(id, played_at, type, opponent_name, side_a_name, side_b_name, status, bank_account_id)")
      .eq("team_id", teamId)
      .eq("matches.status", "final"),
  ]);
  if (summary.error) throw new Error(`Failed to load billing: ${summary.error.message}`);
  if (lines.error) throw new Error(`Failed to load billing lines: ${lines.error.message}`);

  const keyOf = (playerId: string | null, guest: string | null) =>
    playerId ?? `guest:${(guest ?? "").trim().toLowerCase()}`;

  const byKey = new Map<string, BillingLine[]>();
  for (const l of lines.data) {
    const m = l.matches;
    if (!m) continue;
    const key = keyOf(l.player_id, l.guest_name);
    const list = byKey.get(key) ?? [];
    list.push({
      participantId: l.id,
      matchId: m.id,
      playedAt: m.played_at,
      label: m.type === "internal" ? `${m.side_a_name ?? "A"} – ${m.side_b_name ?? "B"}` : (m.opponent_name ?? "—"),
      internal: m.type === "internal",
      amount: l.amount_due,
      isPaid: l.is_paid,
      bankAccountId: m.bank_account_id,
    });
    byKey.set(key, list);
  }

  const people: BillingPerson[] = (summary.data ?? []).map((r) => {
    const key = keyOf(r.player_id, r.name);
    return {
      key,
      playerId: r.player_id,
      name: r.name,
      number: r.jersey_number,
      isGuest: r.is_guest,
      matches: r.matches_count,
      totalDue: r.total_due,
      totalPaid: r.total_paid,
      outstanding: r.outstanding,
      lines: (byKey.get(key) ?? []).sort((a, b) => b.playedAt.localeCompare(a.playedAt)),
    };
  });
  people.sort((a, b) => b.outstanding - a.outstanding || a.name.localeCompare(b.name));

  const totals = people.reduce(
    (t, p) => ({ due: t.due + p.totalDue, paid: t.paid + p.totalPaid, outstanding: t.outstanding + p.outstanding }),
    { due: 0, paid: 0, outstanding: 0 },
  );
  return { people, totals };
}

export type LeaderboardEntry = {
  playerId: string;
  name: string;
  fullName: string;
  number: number | null;
  position: "GK" | "DF" | "MF" | "FW" | null;
  status: "active" | "paused" | "left";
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

/** team_leaderboard for a period (cached per arguments). */
export async function getLeaderboard(
  teamId: string,
  args: { p_from?: string; p_to?: string; p_season?: string },
): Promise<LeaderboardEntry[]> {
  "use cache";
  cacheTag(tags.matches(teamId), tags.players(teamId));
  cacheLife("hours");

  const { data, error } = await createPublicClient().rpc("team_leaderboard", { p_team: teamId, ...args });
  if (error) throw new Error(`Failed to load leaderboard: ${error.message}`);
  return (data ?? []).map((r) => ({
    playerId: r.player_id,
    name: r.display_name || r.full_name,
    fullName: r.full_name,
    number: r.jersey_number,
    position: r.player_position,
    status: r.player_status,
    matchesPlayed: r.matches_played,
    goals: r.goals,
    goalsPerMatch: Number(r.goals_per_match),
    attendancePct: r.attendance_pct,
    mvpCount: r.mvp_count,
    wins: r.wins,
    draws: r.draws,
    losses: r.losses,
    hatTricks: r.hat_tricks,
  }));
}

export async function getPublicPlayer(teamId: string, playerId: string) {
  "use cache";
  cacheTag(tags.players(teamId));
  cacheLife("hours");

  const { data, error } = await createPublicClient()
    .from("players")
    .select("id, full_name, display_name, jersey_number, birth_year, origin, position, preferred_foot, status, joined_on, left_on, avatar_path")
    .eq("team_id", teamId)
    .eq("id", playerId)
    .maybeSingle();
  if (error) throw new Error(`Failed to load player: ${error.message}`);
  return data ? { ...data, avatarUrl: publicAssetUrl(data.avatar_path) } : null;
}

export type ProfileStats = {
  matches_played: number;
  goals: number;
  goals_per_match: number;
  attendance_pct: number;
  mvp_count: number;
  wins: number;
  draws: number;
  losses: number;
  hat_tricks: number;
  pokers: number;
  win_rate_pct: number;
  longest_scoring_streak: number;
  max_goals_in_match: number;
  best_match_id: string | null;
  field_types: { "5": number; "7": number; "11": number };
  goals_by_month: { month: string; goals: number; matches: number }[];
  positions: { slot_key: string; count: number }[];
};

export async function getProfileStats(
  teamId: string,
  playerId: string,
  args: { p_from?: string; p_to?: string; p_season?: string },
): Promise<ProfileStats> {
  "use cache";
  // positions come from lineups attached to matches
  cacheTag(tags.matches(teamId), tags.players(teamId), tags.lineups(teamId));
  cacheLife("hours");

  const { data, error } = await createPublicClient().rpc("player_profile_stats", { p_player: playerId, ...args });
  if (error) throw new Error(`Failed to load profile stats: ${error.message}`);
  const d = (data ?? {}) as Partial<ProfileStats>;
  return {
    matches_played: d.matches_played ?? 0,
    goals: d.goals ?? 0,
    goals_per_match: Number(d.goals_per_match ?? 0),
    attendance_pct: d.attendance_pct ?? 0,
    mvp_count: d.mvp_count ?? 0,
    wins: d.wins ?? 0,
    draws: d.draws ?? 0,
    losses: d.losses ?? 0,
    hat_tricks: d.hat_tricks ?? 0,
    pokers: d.pokers ?? 0,
    win_rate_pct: d.win_rate_pct ?? 0,
    longest_scoring_streak: d.longest_scoring_streak ?? 0,
    max_goals_in_match: d.max_goals_in_match ?? 0,
    best_match_id: d.best_match_id ?? null,
    field_types: d.field_types ?? { "5": 0, "7": 0, "11": 0 },
    goals_by_month: d.goals_by_month ?? [],
    positions: d.positions ?? [],
  };
}

export type MatchLogEntry = {
  matchId: string;
  playedAt: string;
  type: "friendly" | "internal" | "tournament";
  label: string;
  goalsFor: number;
  goalsAgainst: number;
  side: string | null;
  goals: number;
  fieldType: number;
  isMvp: boolean;
  seasonId: string | null;
};

/** Every final match a player took part in, newest first. */
export async function getPlayerMatchLog(teamId: string, playerId: string): Promise<MatchLogEntry[]> {
  "use cache";
  cacheTag(tags.matches(teamId));
  cacheLife("hours");

  const { data, error } = await createPublicClient()
    .from("match_participants")
    .select(
      "id, goals, side, matches!match_participants_match_id_fkey!inner(id, played_at, type, opponent_name, side_a_name, side_b_name, goals_for, goals_against, field_type, mvp_participant_id, season_id, status)",
    )
    .eq("team_id", teamId)
    .eq("player_id", playerId)
    .eq("matches.status", "final");
  if (error) throw new Error(`Failed to load match log: ${error.message}`);
  return data
    .filter((r) => r.matches)
    .map((r) => {
      const m = r.matches;
      return {
        matchId: m.id,
        playedAt: m.played_at,
        type: m.type,
        label: m.type === "internal" ? `${m.side_a_name ?? "A"} – ${m.side_b_name ?? "B"}` : (m.opponent_name ?? "—"),
        goalsFor: m.goals_for,
        goalsAgainst: m.goals_against,
        side: r.side,
        goals: r.goals,
        fieldType: m.field_type,
        isMvp: m.mvp_participant_id === r.id,
        seasonId: m.season_id,
      };
    })
    .sort((a, b) => b.playedAt.localeCompare(a.playedAt));
}

/** Today (yyyy-MM-dd) in the team's time zone, refreshed hourly. */
export async function getTeamToday() {
  "use cache";
  cacheLife("hours");
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());
}
