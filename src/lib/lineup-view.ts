import type { KitPattern } from "@/components/brand/kit-shirt";
import { type FieldType, type FormationId, isFormationId } from "@/lib/formations";
import { fromSlotRows, type SlotRow } from "@/lib/lineup";

/** Display data for a read-only board (public pages, match report). */

export type KitColors = { primary: string; secondary: string; numberColor: string; pattern: KitPattern };

export type SpotView = { number: number | null; name: string | null; isGuest: boolean };

export type LineupView = {
  id: string;
  name: string;
  fieldType: FieldType;
  formation: FormationId;
  isTemplate: boolean;
  updatedAt: string | null;
  match: { id: string; playedAt: string; label: string } | null;
  kit: KitColors | null;
  slots: Record<string, SpotView | null>;
  bench: SpotView[];
  count: number;
};

type DbKit = { primary_color: string; secondary_color: string; number_color: string; pattern: string } | null;
type DbSlot = SlotRow & { players: { full_name: string; display_name: string | null; jersey_number: number | null } | null };
type DbMatch = {
  id: string;
  played_at: string;
  type: string;
  opponent_name: string | null;
  side_a_name: string | null;
  side_b_name: string | null;
} | null;

export type DbLineup = {
  id: string;
  name: string;
  field_type: number;
  formation: string;
  is_template: boolean;
  updated_at: string | null;
  kits: DbKit;
  matches: DbMatch;
  lineup_slots: DbSlot[];
};

export const LINEUP_SELECT =
  "id, name, field_type, formation, is_template, updated_at, kits(primary_color, secondary_color, number_color, pattern), matches(id, played_at, type, opponent_name, side_a_name, side_b_name), lineup_slots(slot_key, is_bench, player_id, guest_name, jersey_number, players(full_name, display_name, jersey_number))";

export function matchLabel(m: NonNullable<DbMatch>) {
  return m.type === "internal" ? `${m.side_a_name ?? "A"} – ${m.side_b_name ?? "B"}` : (m.opponent_name ?? "—");
}

export function kitColors(k: DbKit): KitColors | null {
  return k
    ? { primary: k.primary_color, secondary: k.secondary_color, numberColor: k.number_color, pattern: k.pattern as KitPattern }
    : null;
}

/** DB row (with slots and player names) -> LineupView; null if the formation is unknown. */
export function toLineupView(row: DbLineup): LineupView | null {
  if (!isFormationId(row.formation)) return null;
  const board = fromSlotRows(row.formation, row.lineup_slots);
  const names = new Map(row.lineup_slots.filter((s) => s.player_id && s.players).map((s) => [s.player_id!, s.players!]));
  const view = (o: { playerId: string | null; guestName: string | null; number: number | null } | null): SpotView | null => {
    if (!o) return null;
    const p = o.playerId ? names.get(o.playerId) : undefined;
    return {
      // the player's current number wins over the snapshot taken when placed
      number: p?.jersey_number ?? o.number,
      name: p ? p.display_name || p.full_name : o.guestName,
      isGuest: !o.playerId && !!o.guestName,
    };
  };
  const slots = Object.fromEntries(Object.entries(board.slots).map(([k, o]) => [k, view(o)]));
  return {
    id: row.id,
    name: row.name,
    fieldType: board.fieldType,
    formation: board.formation,
    isTemplate: row.is_template,
    updatedAt: row.updated_at,
    match: row.matches ? { id: row.matches.id, playedAt: row.matches.played_at, label: matchLabel(row.matches) } : null,
    kit: kitColors(row.kits),
    slots,
    bench: board.bench.map((o) => view(o)!),
    count: Object.values(slots).filter(Boolean).length + board.bench.length,
  };
}
