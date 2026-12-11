import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { tags } from "@/lib/cache-tags";
import { isFormationId } from "@/lib/formations";
import { fromSlotRows } from "@/lib/lineup";
import { type DbLineup, kitColors, LINEUP_SELECT, type LineupView, matchLabel, toLineupView } from "@/lib/lineup-view";
import { createPublicClient } from "@/lib/supabase/public";
import { createClient } from "@/lib/supabase/server";

// ---------- Public (anonymous, cached; RLS hides lineups of draft matches) ----------

export async function getPublicLineups(teamId: string): Promise<LineupView[]> {
  "use cache";
  cacheTag(tags.lineups(teamId), tags.players(teamId), tags.matches(teamId));
  cacheLife("hours");

  const { data, error } = await createPublicClient()
    .from("lineups")
    .select(LINEUP_SELECT)
    .eq("team_id", teamId)
    .order("updated_at", { ascending: false })
    .limit(60);
  if (error) throw new Error(`Failed to load lineups: ${error.message}`);
  return (data as DbLineup[]).map(toLineupView).filter((l): l is LineupView => l !== null);
}

export async function getPublicLineup(teamId: string, id: string): Promise<LineupView | null> {
  "use cache";
  cacheTag(tags.lineups(teamId), tags.players(teamId), tags.matches(teamId));
  cacheLife("hours");

  const { data, error } = await createPublicClient()
    .from("lineups")
    .select(LINEUP_SELECT)
    .eq("team_id", teamId)
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`Failed to load lineup: ${error.message}`);
  return data ? toLineupView(data as DbLineup) : null;
}

export async function getMatchLineup(teamId: string, matchId: string): Promise<LineupView | null> {
  "use cache";
  cacheTag(tags.lineups(teamId), tags.players(teamId), tags.matches(teamId));
  cacheLife("hours");

  const { data, error } = await createPublicClient()
    .from("lineups")
    .select(LINEUP_SELECT)
    .eq("team_id", teamId)
    .eq("match_id", matchId)
    .maybeSingle();
  if (error) throw new Error(`Failed to load match lineup: ${error.message}`);
  return data ? toLineupView(data as DbLineup) : null;
}

// ---------- Admin (signed-in session) ----------

export async function listLineupsForAdmin(teamId: string): Promise<LineupView[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("lineups")
    .select(LINEUP_SELECT)
    .eq("team_id", teamId)
    .order("is_template", { ascending: false })
    .order("updated_at", { ascending: false });
  if (error) throw new Error(`Failed to load lineups: ${error.message}`);
  return (data as DbLineup[]).map(toLineupView).filter((l): l is LineupView => l !== null);
}

export type EditorPlayer = { id: string; name: string; number: number | null; status: "active" | "paused" | "left" };
export type EditorKit = { id: string; name: string; colors: NonNullable<ReturnType<typeof kitColors>> };
export type EditorMatch = {
  id: string;
  playedAt: string;
  label: string;
  fieldType: number;
  kitId: string | null;
  people: { playerId: string | null; guestName: string | null; number: number | null }[];
};

/** Everything the board editor needs: squad, kits and recent matches with their participants. */
export async function getEditorContext(teamId: string) {
  const supabase = await createClient();
  const [players, kits, matches] = await Promise.all([
    supabase
      .from("players")
      .select("id, full_name, display_name, jersey_number, status")
      .eq("team_id", teamId)
      .order("jersey_number", { ascending: true, nullsFirst: false })
      .order("full_name"),
    supabase
      .from("kits")
      .select("id, name, primary_color, secondary_color, number_color, pattern")
      .eq("team_id", teamId)
      .order("sort_order"),
    supabase
      .from("matches")
      .select(
        "id, played_at, type, opponent_name, side_a_name, side_b_name, field_type, kit_id, match_participants!match_participants_match_id_fkey(player_id, guest_name, jersey_number)",
      )
      .eq("team_id", teamId)
      .order("played_at", { ascending: false })
      .limit(40),
  ]);
  for (const r of [players, kits, matches]) if (r.error) throw new Error(`Failed to load tactics data: ${r.error.message}`);

  return {
    players: (players.data ?? []).map(
      (p): EditorPlayer => ({ id: p.id, name: p.display_name || p.full_name, number: p.jersey_number, status: p.status }),
    ),
    kits: (kits.data ?? []).map((k): EditorKit => ({ id: k.id, name: k.name, colors: kitColors(k)! })),
    matches: (matches.data ?? []).map(
      (m): EditorMatch => ({
        id: m.id,
        playedAt: m.played_at,
        label: matchLabel(m),
        fieldType: m.field_type,
        kitId: m.kit_id,
        people: (m.match_participants ?? []).map((p) => ({ playerId: p.player_id, guestName: p.guest_name, number: p.jersey_number })),
      }),
    ),
  };
}

export type EditableLineup = NonNullable<Awaited<ReturnType<typeof getLineupForEdit>>>;

export async function getLineupForEdit(teamId: string, id: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("lineups")
    .select("id, name, field_type, formation, kit_id, is_template, match_id, lineup_slots(slot_key, is_bench, player_id, guest_name, jersey_number)")
    .eq("team_id", teamId)
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`Failed to load lineup: ${error.message}`);
  if (!data || !isFormationId(data.formation)) return null;
  return {
    id: data.id,
    name: data.name,
    kitId: data.kit_id ?? "",
    matchId: data.match_id ?? "",
    isTemplate: data.is_template,
    board: fromSlotRows(data.formation, data.lineup_slots),
  };
}
