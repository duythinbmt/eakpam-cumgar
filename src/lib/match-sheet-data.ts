import "server-only";
import { TZDate } from "@date-fns/tz";
import { format } from "date-fns";
import { TEAM_TIME_ZONE } from "@/lib/dates";
import { accountLabel } from "@/lib/bank-accounts";
import { boardPeople } from "@/lib/lineup";
import { createClient } from "@/lib/supabase/server";

export type SheetPlayer = {
  id: string;
  name: string;
  fullName: string;
  number: number | null;
  status: "active" | "paused" | "left";
  frequency: number; // appearances in the last 10 final matches
};

export type SheetLineup = {
  id: string;
  name: string;
  formation: string;
  fieldType: 5 | 7 | 11;
  kitId: string | null;
  isTemplate: boolean;
  matchId: string | null;
  updatedAt: string | null;
  people: { playerId: string | null; guestName: string | null }[];
};

export type SheetContext = {
  players: SheetPlayer[];
  kits: { id: string; name: string }[];
  seasons: { id: string; name: string; startsOn: string; endsOn: string | null }[];
  opponents: string[];
  lineups: SheetLineup[];
  /** Receiving accounts, default first. */
  bankAccounts: { id: string; label: string; isDefault: boolean }[];
  defaults: { fieldType: 5 | 7 | 11; kitId: string; roundingStep: 1 | 1000 | 5000 | 10000; bankAccountId: string };
};

const asField = (n: number | null | undefined): 5 | 7 | 11 => (n === 5 || n === 11 ? n : 7);
const asStep = (n: number | null | undefined): 1 | 1000 | 5000 | 10000 =>
  n === 1 || n === 5000 || n === 10000 ? n : 1000;

/** Everything the match sheet needs, read with the admin session (RLS applies). */
export async function getSheetContext(teamId: string): Promise<SheetContext> {
  const supabase = await createClient();
  const [team, players, kits, seasons, recent, lineups, accounts] = await Promise.all([
    supabase.from("teams").select("default_field_type, default_kit_id, rounding_step").eq("id", teamId).single(),
    supabase
      .from("players")
      .select("id, full_name, display_name, jersey_number, status")
      .eq("team_id", teamId)
      .order("jersey_number", { ascending: true, nullsFirst: false }),
    supabase.from("kits").select("id, name").eq("team_id", teamId).order("sort_order"),
    supabase.from("seasons").select("id, name, starts_on, ends_on").eq("team_id", teamId).order("starts_on", { ascending: false }),
    supabase
      .from("matches")
      .select("id, field_type, kit_id, opponent_name, status, match_participants!match_participants_match_id_fkey(player_id)")
      .eq("team_id", teamId)
      .order("played_at", { ascending: false })
      .limit(50),
    supabase
      .from("lineups")
      .select("id, name, formation, field_type, kit_id, is_template, match_id, updated_at, lineup_slots(slot_key, is_bench, player_id, guest_name, jersey_number)")
      .eq("team_id", teamId)
      .order("updated_at", { ascending: false })
      .limit(30),
    supabase
      .from("bank_accounts")
      .select("id, label, bin, account_no, account_name, is_default")
      .eq("team_id", teamId)
      .order("is_default", { ascending: false })
      .order("created_at"),
  ]);
  for (const r of [team, players, kits, seasons, recent, lineups, accounts]) {
    if (r.error) throw new Error(`Failed to load match sheet data: ${r.error.message}`);
  }

  const finals = (recent.data ?? []).filter((m) => m.status === "final");
  const frequency = new Map<string, number>();
  for (const m of finals.slice(0, 10)) {
    for (const p of m.match_participants ?? []) {
      if (p.player_id) frequency.set(p.player_id, (frequency.get(p.player_id) ?? 0) + 1);
    }
  }
  const opponents = [...new Set(finals.map((m) => m.opponent_name?.trim()).filter((n): n is string => !!n))];
  const last = finals[0];

  return {
    players: (players.data ?? []).map((p) => ({
      id: p.id,
      name: p.display_name || p.full_name,
      fullName: p.full_name,
      number: p.jersey_number,
      status: p.status,
      frequency: frequency.get(p.id) ?? 0,
    })),
    kits: kits.data ?? [],
    seasons: (seasons.data ?? []).map((s) => ({ id: s.id, name: s.name, startsOn: s.starts_on, endsOn: s.ends_on })),
    opponents,
    lineups: (lineups.data ?? []).map((l) => ({
      id: l.id,
      name: l.name,
      formation: l.formation,
      fieldType: asField(l.field_type),
      kitId: l.kit_id,
      isTemplate: l.is_template,
      matchId: l.match_id,
      updatedAt: l.updated_at,
      people: boardPeople(l.lineup_slots),
    })),
    bankAccounts: (accounts.data ?? []).map((a) => ({
      id: a.id,
      isDefault: a.is_default,
      label: accountLabel({ id: a.id, label: a.label, bin: a.bin, accountNo: a.account_no, accountName: a.account_name, isDefault: a.is_default }),
    })),
    defaults: {
      // Smart defaults: same pitch and kit as the last match, else team defaults.
      fieldType: asField(last?.field_type ?? team.data?.default_field_type),
      kitId: last?.kit_id ?? team.data?.default_kit_id ?? "",
      roundingStep: asStep(team.data?.rounding_step),
      bankAccountId: (accounts.data ?? []).find((a) => a.is_default)?.id ?? "",
    },
  };
}

export type EditableMatch = Awaited<ReturnType<typeof getMatchForEdit>>;

export async function getMatchForEdit(teamId: string, matchId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("matches")
    .select("*, match_participants!match_participants_match_id_fkey(*), lineups(id)")
    .eq("team_id", teamId)
    .eq("id", matchId)
    .maybeSingle();
  if (error) throw new Error(`Failed to load match: ${error.message}`);
  if (!data) return null;
  return {
    ...data,
    playedAtLocal: format(new TZDate(data.played_at, TEAM_TIME_ZONE), "yyyy-MM-dd'T'HH:mm"),
  };
}

export async function listRecentMatches(teamId: string, limit = 5) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("matches")
    .select("id, played_at, type, opponent_name, side_a_name, side_b_name, goals_for, goals_against, status, total_cost, match_participants!match_participants_match_id_fkey(count)")
    .eq("team_id", teamId)
    .order("played_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(`Failed to load matches: ${error.message}`);
  return data.map(({ match_participants, ...m }) => ({ ...m, participantCount: match_participants?.[0]?.count ?? 0 }));
}
