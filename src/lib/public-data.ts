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
      "id, played_at, type, opponent_name, side_a_name, side_b_name, venue, field_type, goals_for, goals_against, opponent_own_goals, total_cost, mvp_participant_id, note, match_participants!match_participants_match_id_fkey(id, player_id, guest_name, side, goals, amount_due, is_paid, players(full_name, display_name, jersey_number))",
    )
    .eq("team_id", teamId)
    .eq("id", matchId)
    .eq("status", "final")
    .maybeSingle();
  if (error) throw new Error(`Failed to load match: ${error.message}`);
  return data;
}
