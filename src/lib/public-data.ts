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
      .select("id, full_name, display_name, jersey_number, birth_year, position, preferred_foot, status, avatar_path")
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
      position: p.position,
      foot: p.preferred_foot,
      status: p.status,
      avatarUrl: publicAssetUrl(p.avatar_path),
      stats: { matches: s?.matches_played ?? 0, goals: s?.goals ?? 0, attendancePct: s?.attendance_pct ?? 0 },
    };
  });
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

export async function getLastMatch(teamId: string) {
  "use cache";
  cacheTag(tags.matches(teamId));
  cacheLife("hours");

  const { data, error } = await createPublicClient()
    .from("matches")
    .select("id, played_at, type, opponent_name, side_a_name, side_b_name, goals_for, goals_against, field_type, venue")
    .eq("team_id", teamId)
    .eq("status", "final")
    .order("played_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(`Failed to load last match: ${error.message}`);
  return data;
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
      "id, played_at, type, opponent_name, side_a_name, side_b_name, venue, field_type, goals_for, goals_against, opponent_own_goals, total_cost, cost_breakdown, mvp_participant_id, note, kits(name, primary_color, secondary_color, number_color, pattern), match_participants!match_participants_match_id_fkey(id, player_id, guest_name, side, goals, amount_due, is_paid, jersey_number, players(full_name, display_name, jersey_number))",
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
      .select("id, player_id, guest_name, amount_due, is_paid, matches!match_participants_match_id_fkey!inner(id, played_at, type, opponent_name, side_a_name, side_b_name, status)")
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
