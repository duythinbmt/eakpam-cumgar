import { benchKey, FORMATIONS, type FieldType, type FormationId, isBenchKey } from "@/lib/formations";

/**
 * Pure tactics-board logic (no React): placing, swapping, benching, changing
 * formation, typing a jersey number, and converting to/from lineup_slots rows.
 */

/** Who stands in a slot: a squad player, a guest, or only a jersey number. */
export type Occupant = { playerId: string | null; guestName: string | null; number: number | null };

export type Board = {
  fieldType: FieldType;
  formation: FormationId;
  slots: Record<string, Occupant | null>;
  bench: Occupant[];
};

export type Loc = { kind: "slot"; key: string } | { kind: "bench"; index: number } | { kind: "roster" };

export type SlotRow = {
  slot_key: string;
  is_bench: boolean;
  player_id: string | null;
  guest_name: string | null;
  jersey_number: number | null;
};

/** Stable identity of an occupant; number-only occupants have none. */
export function occupantId(o: Occupant): string | null {
  if (o.playerId) return `p:${o.playerId}`;
  if (o.guestName?.trim()) return `g:${o.guestName.trim().toLowerCase()}`;
  return null;
}

export function emptyBoard(formation: FormationId): Board {
  const f = FORMATIONS[formation];
  return { fieldType: f.fieldType, formation, slots: Object.fromEntries(f.slots.map((s) => [s.key, null])), bench: [] };
}

export function at(board: Board, loc: Loc): Occupant | null {
  if (loc.kind === "slot") return board.slots[loc.key] ?? null;
  if (loc.kind === "bench") return board.bench[loc.index] ?? null;
  return null;
}

/** Where an occupant (by identity) currently is on the board, if anywhere. */
export function locate(board: Board, id: string | null): Loc | null {
  if (!id) return null;
  for (const [key, o] of Object.entries(board.slots)) if (o && occupantId(o) === id) return { kind: "slot", key };
  const index = board.bench.findIndex((o) => occupantId(o) === id);
  return index >= 0 ? { kind: "bench", index } : null;
}

/** Identities already placed (field or bench). */
export function placedIds(board: Board): Set<string> {
  const ids = new Set<string>();
  for (const o of [...Object.values(board.slots), ...board.bench]) {
    const id = o && occupantId(o);
    if (id) ids.add(id);
  }
  return ids;
}

const sameLoc = (a: Loc, b: Loc) =>
  a.kind === b.kind &&
  (a.kind !== "slot" || a.key === (b as { key: string }).key) &&
  (a.kind !== "bench" || a.index === (b as { index: number }).index);

/**
 * Move an occupant. From the roster, `item` says who; a roster player who is
 * already on the board is moved from where they are. Dropping on a taken
 * slot swaps (slot ↔ slot, bench ↔ slot); a player displaced by someone from
 * the roster goes to the bench. Dropping on the roster takes them off.
 */
export function move(board: Board, from: Loc, to: Loc, item?: Occupant): Board {
  if (from.kind === "roster") {
    if (!item) return board;
    const current = locate(board, occupantId(item));
    if (current) return move(board, current, to);
  }
  const moving = from.kind === "roster" ? item! : at(board, from);
  if (!moving || sameLoc(from, to)) return board;
  if (to.kind === "slot" && !(to.key in board.slots)) return board;

  const slots = { ...board.slots };
  const bench = [...board.bench];

  if (to.kind === "roster") {
    if (from.kind === "slot") slots[from.key] = null;
    if (from.kind === "bench") bench.splice(from.index, 1);
    return { ...board, slots, bench };
  }

  if (to.kind === "slot") {
    const displaced = slots[to.key] ?? null;
    slots[to.key] = moving;
    if (from.kind === "slot") slots[from.key] = displaced;
    else if (from.kind === "bench") bench.splice(from.index, 1, ...(displaced ? [displaced] : []));
    else if (displaced) bench.push(displaced);
    return { ...board, slots, bench };
  }

  // to bench
  if (from.kind === "slot") slots[from.key] = null;
  let index = Math.min(Math.max(to.index, 0), bench.length);
  if (from.kind === "bench") {
    bench.splice(from.index, 1);
    if (from.index < index) index -= 1;
  }
  bench.splice(Math.min(index, bench.length), 0, moving);
  return { ...board, slots, bench };
}

/**
 * Switch formation: players keep their order — the n-th slot of the old
 * formation goes to the n-th slot of the new one (empty stays empty);
 * whoever does not fit goes to the bench, ahead of the existing bench.
 */
export function changeFormation(board: Board, formation: FormationId): Board {
  if (formation === board.formation) return board;
  const ordered = FORMATIONS[board.formation].slots.map((s) => board.slots[s.key] ?? null);
  const next = emptyBoard(formation);
  const keys = FORMATIONS[formation].slots.map((s) => s.key);
  keys.forEach((key, i) => {
    next.slots[key] = ordered[i] ?? null;
  });
  const overflow = ordered.slice(keys.length).filter((o): o is Occupant => !!o);
  return { ...next, bench: [...overflow, ...board.bench] };
}

export type RosterPlayer = { id: string; number: number | null; status: "active" | "paused" | "left" };

/**
 * Type a jersey number into a slot: an active player wearing it is placed
 * (moved if already on the board); otherwise the slot keeps only the number.
 * null clears the slot.
 */
export function setNumber(board: Board, slotKey: string, number: number | null, players: RosterPlayer[]): Board {
  if (!(slotKey in board.slots)) return board;
  if (number === null) return { ...board, slots: { ...board.slots, [slotKey]: null } };
  const match = players.find((p) => p.status === "active" && p.number === number);
  if (match) return move(board, { kind: "roster" }, { kind: "slot", key: slotKey }, { playerId: match.id, guestName: null, number });
  const displaced = board.slots[slotKey];
  return {
    ...board,
    slots: { ...board.slots, [slotKey]: { playerId: null, guestName: null, number } },
    bench: displaced && occupantId(displaced) ? [...board.bench, displaced] : board.bench,
  };
}

/** Board -> lineup_slots rows (empty field slots are not stored). */
export function toSlotRows(board: Board): SlotRow[] {
  const row = (slot_key: string, is_bench: boolean, o: Occupant): SlotRow => ({
    slot_key,
    is_bench,
    player_id: o.playerId,
    guest_name: o.playerId ? null : o.guestName?.trim() || null,
    jersey_number: o.number,
  });
  return [
    ...FORMATIONS[board.formation].slots.flatMap((s) => {
      const o = board.slots[s.key];
      return o ? [row(s.key, false, o)] : [];
    }),
    ...board.bench.map((o, i) => row(benchKey(i), true, o)),
  ];
}

/**
 * lineup_slots rows -> Board. Rows whose key is not in the formation (data
 * from an older formation) are kept on the bench rather than lost.
 */
export function fromSlotRows(formation: FormationId, rows: SlotRow[]): Board {
  const board = emptyBoard(formation);
  const benchRows: { order: number; o: Occupant }[] = [];
  for (const r of rows) {
    const o: Occupant = { playerId: r.player_id, guestName: r.guest_name, number: r.jersey_number };
    if (!r.is_bench && !isBenchKey(r.slot_key) && r.slot_key in board.slots) board.slots[r.slot_key] = o;
    else benchRows.push({ order: isBenchKey(r.slot_key) ? Number(r.slot_key.slice(6)) : 1000, o });
  }
  board.bench = benchRows.sort((a, b) => a.order - b.order).map((b) => b.o);
  return board;
}

/** Everyone on the board (field first, then bench), for prefilling attendance. */
export function boardPeople(rows: SlotRow[]): { playerId: string | null; guestName: string | null }[] {
  const seen = new Set<string>();
  const out: { playerId: string | null; guestName: string | null }[] = [];
  for (const r of [...rows].sort((a, b) => Number(a.is_bench) - Number(b.is_bench))) {
    const id = occupantId({ playerId: r.player_id, guestName: r.guest_name, number: r.jersey_number });
    if (!id || seen.has(id)) continue;
    seen.add(id);
    out.push({ playerId: r.player_id, guestName: r.player_id ? null : r.guest_name?.trim() || null });
  }
  return out;
}
