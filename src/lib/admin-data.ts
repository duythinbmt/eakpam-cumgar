import "server-only";
import { createClient } from "@/lib/supabase/server";

/** Admin-side reads use the signed-in session, so RLS applies. */

export async function getTeamSettings(teamId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase.from("teams").select("*").eq("id", teamId).single();
  if (error) throw new Error(`Failed to load team: ${error.message}`);
  return data;
}

export async function listKits(teamId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("kits")
    .select("id, name, primary_color, secondary_color, number_color, pattern")
    .eq("team_id", teamId)
    .order("sort_order");
  if (error) throw new Error(`Failed to load kits: ${error.message}`);
  return data;
}

export async function listAdmins(teamId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("team_admins")
    .select("email, role, created_at")
    .eq("team_id", teamId)
    .order("role", { ascending: false })
    .order("created_at");
  if (error) throw new Error(`Failed to load admins: ${error.message}`);
  return data;
}

export async function listSeasons(teamId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("seasons")
    .select("id, name, starts_on, ends_on")
    .eq("team_id", teamId)
    .order("starts_on", { ascending: false });
  if (error) throw new Error(`Failed to load seasons: ${error.message}`);
  return data;
}

export type AdminPlayer = Awaited<ReturnType<typeof listPlayersForAdmin>>[number];

export async function listPlayersForAdmin(teamId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("players")
    .select(
      "id, full_name, display_name, jersey_number, birth_year, position, preferred_foot, status, joined_on, left_on, avatar_path, match_participants(count)",
    )
    .eq("team_id", teamId)
    .order("jersey_number", { ascending: true, nullsFirst: false })
    .order("full_name");
  if (error) throw new Error(`Failed to load players: ${error.message}`);
  return data.map(({ match_participants, ...p }) => ({
    ...p,
    matchCount: match_participants?.[0]?.count ?? 0,
  }));
}
