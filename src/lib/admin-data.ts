import "server-only";
import { createClient } from "@/lib/supabase/server";

/** Admin-side reads use the signed-in session, so RLS applies. */

export async function getTeamSettings(teamId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase.from("teams").select("*").eq("id", teamId).single();
  if (error) throw new Error(`Failed to load team: ${error.message}`);
  return data;
}

/** The team's receiving accounts, default first. */
export async function listBankAccounts(teamId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("bank_accounts")
    .select("id, label, bin, account_no, account_name, is_default, created_at")
    .eq("team_id", teamId)
    .order("is_default", { ascending: false })
    .order("created_at");
  if (error) throw new Error(`Failed to load bank accounts: ${error.message}`);
  return data.map((a) => ({ id: a.id, label: a.label, bin: a.bin, accountNo: a.account_no, accountName: a.account_name, isDefault: a.is_default }));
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

export type AdminKit = Awaited<ReturnType<typeof listKitsForAdmin>>[number];

export async function listKitsForAdmin(teamId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("kits")
    .select("id, name, kind, season_label, primary_color, secondary_color, number_color, pattern, image_path, description, sort_order")
    .eq("team_id", teamId)
    .order("sort_order")
    .order("created_at");
  if (error) throw new Error(`Failed to load kits: ${error.message}`);
  return data;
}

export type AdminAnnouncement = Awaited<ReturnType<typeof listAnnouncements>>[number];

export async function listAnnouncements(teamId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("announcements")
    .select("id, title, body, is_pinned, created_at")
    .eq("team_id", teamId)
    .order("is_pinned", { ascending: false })
    .order("created_at", { ascending: false });
  if (error) throw new Error(`Failed to load announcements: ${error.message}`);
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
      "id, full_name, display_name, jersey_number, birth_year, origin, position, preferred_foot, status, joined_on, left_on, avatar_path, match_participants(count)",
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

export type AdminBillingRow = Awaited<ReturnType<typeof listBillingRows>>[number];

/** Every participant of a final match, newest first (admin view of dues). */
export async function listBillingRows(teamId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("match_participants")
    .select(
      "id, player_id, guest_name, amount_due, is_paid, paid_at, payment_note, jersey_number, players(full_name, display_name), matches!match_participants_match_id_fkey!inner(id, played_at, type, opponent_name, side_a_name, side_b_name, status)",
    )
    .eq("team_id", teamId)
    .eq("matches.status", "final"); // sorted by match date below
  if (error) throw new Error(`Failed to load dues: ${error.message}`);
  return data
    .filter((r) => r.matches)
    .map((r) => ({
      id: r.id,
      name: r.players ? r.players.display_name || r.players.full_name : (r.guest_name ?? "?"),
      isGuest: !r.player_id,
      number: r.jersey_number,
      amount: r.amount_due,
      isPaid: r.is_paid,
      paidAt: r.paid_at,
      note: r.payment_note,
      matchId: r.matches.id,
      playedAt: r.matches.played_at,
      matchLabel:
        r.matches.type === "internal"
          ? `${r.matches.side_a_name ?? "A"} – ${r.matches.side_b_name ?? "B"}`
          : (r.matches.opponent_name ?? "—"),
    }))
    .sort((a, b) => b.playedAt.localeCompare(a.playedAt) || a.name.localeCompare(b.name));
}
