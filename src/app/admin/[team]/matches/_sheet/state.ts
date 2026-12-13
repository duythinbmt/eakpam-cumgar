import { splitCost } from "@/lib/billing";
import type { MatchSheetInput, MatchType } from "@/lib/schemas/match";

export type Side = "A" | "B";

export type Row = {
  key: string; // player id, or "guest:<uuid>"
  id: string | null; // match_participants.id when editing
  playerId: string | null;
  guestName: string;
  side: Side | null;
  goals: number;
  override: number | null;
  /** Percent of a full share (50/75/80); null or missing (old drafts) = full share. */
  sharePct?: number | null;
  isPaid: boolean;
};

export type Breakdown = { pitch: number; water: number; referee: number; other: number };

export type SheetState = {
  id: string | null;
  playedAt: string; // yyyy-MM-ddTHH:mm in team time
  type: MatchType;
  opponentName: string;
  sideAName: string;
  sideBName: string;
  venue: string;
  fieldType: 5 | 7 | 11;
  kitId: string;
  seasonId: string; // "" = automatic by date
  goalsFor: number;
  goalsAgainst: number;
  opponentOwnGoals: number;
  totalCost: number;
  breakdown: Breakdown | null;
  roundingStep: 1 | 1000 | 5000 | 10000;
  note: string;
  mvpKey: string | null;
  rows: Record<string, Row>;
  order: string[]; // attendance order of present keys
  /** Lineup attached to the match on save (set by "fill in from a line-up"). */
  lineupId?: string | null;
  /** Receiving account; "" (or missing in old drafts) = the team's default. */
  bankAccountId?: string;
};

export type LineupPerson = { key: string; playerId: string | null; guestName: string | null };

export type Action =
  | { type: "set"; patch: Partial<SheetState> }
  | { type: "load"; state: SheetState }
  | { type: "toggle"; key: string; playerId: string | null; guestName?: string }
  | { type: "selectAll"; playerIds: string[] }
  | { type: "clear" }
  | { type: "addGuest"; name: string; key: string }
  | { type: "removeRow"; key: string }
  | { type: "row"; key: string; patch: Partial<Row> }
  | { type: "allPaid"; paid: boolean }
  | { type: "breakdown"; field: keyof Breakdown; amount: number }
  | {
      type: "fromLineup";
      lineupId: string | null;
      fieldType: 5 | 7 | 11;
      kitId: string | null;
      /** guests carry a fresh key; players use their id */
      people: LineupPerson[];
    };

function newRow(key: string, playerId: string | null, guestName = ""): Row {
  return { key, id: null, playerId, guestName, side: null, goals: 0, override: null, sharePct: null, isPaid: false };
}

function withoutKey(state: SheetState, key: string): SheetState {
  const rows = { ...state.rows };
  delete rows[key];
  return { ...state, rows, order: state.order.filter((k) => k !== key), mvpKey: state.mvpKey === key ? null : state.mvpKey };
}

const sum = (b: Breakdown) => b.pitch + b.water + b.referee + b.other;

export function reducer(state: SheetState, action: Action): SheetState {
  switch (action.type) {
    case "set":
      return { ...state, ...action.patch };
    case "load":
      return action.state;
    case "toggle": {
      const existing = state.rows[action.key];
      const internal = state.type === "internal";
      if (!existing) {
        const row = newRow(action.key, action.playerId, action.guestName);
        if (internal) row.side = "A";
        return { ...state, rows: { ...state.rows, [action.key]: row }, order: [...state.order, action.key] };
      }
      // Internal match: off -> A -> B -> off. Otherwise: on <-> off.
      if (internal && existing.side === "A") {
        return { ...state, rows: { ...state.rows, [action.key]: { ...existing, side: "B" } } };
      }
      return withoutKey(state, action.key);
    }
    case "selectAll": {
      const rows = { ...state.rows };
      const order = [...state.order];
      for (const id of action.playerIds) {
        if (!rows[id]) {
          rows[id] = { ...newRow(id, id), side: state.type === "internal" ? "A" : null };
          order.push(id);
        }
      }
      return { ...state, rows, order };
    }
    case "clear":
      return { ...state, rows: {}, order: [], mvpKey: null };
    case "addGuest": {
      const row = { ...newRow(action.key, null, action.name), side: state.type === "internal" ? ("A" as Side) : null };
      return { ...state, rows: { ...state.rows, [action.key]: row }, order: [...state.order, action.key] };
    }
    case "removeRow":
      return withoutKey(state, action.key);
    case "row": {
      const row = state.rows[action.key];
      if (!row) return state;
      return { ...state, rows: { ...state.rows, [action.key]: { ...row, ...action.patch } } };
    }
    case "allPaid": {
      const rows = Object.fromEntries(Object.entries(state.rows).map(([k, r]) => [k, { ...r, isPaid: action.paid }]));
      return { ...state, rows };
    }
    case "fromLineup": {
      // Mark everyone on the line-up present (keeps who is already there).
      const rows = { ...state.rows };
      const order = [...state.order];
      const side = state.type === "internal" ? ("A" as Side) : null;
      const guestNames = new Set(
        Object.values(rows)
          .filter((r) => !r.playerId)
          .map((r) => r.guestName.trim().toLowerCase()),
      );
      for (const person of action.people) {
        if (person.playerId) {
          if (rows[person.playerId]) continue;
          rows[person.playerId] = { ...newRow(person.playerId, person.playerId), side };
          order.push(person.playerId);
        } else if (person.guestName && !guestNames.has(person.guestName.trim().toLowerCase())) {
          guestNames.add(person.guestName.trim().toLowerCase());
          rows[person.key] = { ...newRow(person.key, null, person.guestName.trim()), side };
          order.push(person.key);
        }
      }
      return {
        ...state,
        rows,
        order,
        fieldType: action.fieldType,
        kitId: action.kitId ?? state.kitId,
        lineupId: action.lineupId,
      };
    }
    case "breakdown": {
      const breakdown = { ...(state.breakdown ?? { pitch: 0, water: 0, referee: 0, other: 0 }), [action.field]: action.amount };
      return { ...state, breakdown, totalCost: sum(breakdown) };
    }
  }
}

export function presentRows(state: SheetState): Row[] {
  return state.order.map((k) => state.rows[k]).filter((r): r is Row => !!r);
}

export function computeSplit(state: SheetState) {
  return splitCost({
    total: state.totalCost,
    step: state.roundingStep,
    people: presentRows(state).map((r) => ({ id: r.key, override: r.override, share: r.sharePct })),
  });
}

/** Goals entered per side vs the score (soft warning, never blocks saving). */
export function goalCheck(state: SheetState) {
  const rows = presentRows(state);
  if (state.type === "internal") {
    const a = rows.filter((r) => r.side === "A").reduce((s, r) => s + r.goals, 0);
    const b = rows.filter((r) => r.side === "B").reduce((s, r) => s + r.goals, 0);
    return { ok: a === state.goalsFor && b === state.goalsAgainst, entered: a, expected: state.goalsFor, enteredB: b, expectedB: state.goalsAgainst };
  }
  const entered = rows.reduce((s, r) => s + r.goals, 0) + state.opponentOwnGoals;
  return { ok: entered === state.goalsFor, entered, expected: state.goalsFor, enteredB: 0, expectedB: 0 };
}

export function toPayload(state: SheetState): MatchSheetInput {
  return {
    id: state.id,
    playedAt: state.playedAt,
    type: state.type,
    opponentName: state.opponentName,
    sideAName: state.sideAName,
    sideBName: state.sideBName,
    venue: state.venue,
    fieldType: state.fieldType,
    kitId: state.kitId,
    seasonId: state.seasonId,
    goalsFor: state.goalsFor,
    goalsAgainst: state.goalsAgainst,
    opponentOwnGoals: state.type === "internal" ? 0 : state.opponentOwnGoals,
    totalCost: state.totalCost,
    breakdown: state.breakdown,
    roundingStep: state.roundingStep,
    note: state.note,
    mvpKey: state.mvpKey,
    lineupId: state.lineupId ?? null,
    bankAccountId: state.bankAccountId ?? "",
    participants: presentRows(state).map((r) => ({
      key: r.key,
      id: r.id,
      playerId: r.playerId,
      guestName: r.guestName,
      side: state.type === "internal" ? (r.side ?? "A") : null,
      goals: r.goals,
      override: r.override,
      sharePct: r.override === null ? (r.sharePct ?? null) : null,
      isPaid: r.isPaid,
    })),
  };
}

export type DraftEnvelope = { savedAt: number; state: SheetState };

export function emptySheet(
  defaults: { fieldType: 5 | 7 | 11; kitId: string; roundingStep: 1 | 1000 | 5000 | 10000; bankAccountId?: string },
  playedAt: string,
): SheetState {
  return {
    id: null,
    playedAt,
    type: "friendly",
    opponentName: "",
    sideAName: "",
    sideBName: "",
    venue: "",
    fieldType: defaults.fieldType,
    kitId: defaults.kitId,
    seasonId: "",
    goalsFor: 0,
    goalsAgainst: 0,
    opponentOwnGoals: 0,
    totalCost: 0,
    breakdown: null,
    roundingStep: defaults.roundingStep,
    note: "",
    mvpKey: null,
    rows: {},
    order: [],
    lineupId: null,
    bankAccountId: defaults.bankAccountId ?? "",
  };
}

type DbParticipant = {
  id: string;
  player_id: string | null;
  guest_name: string | null;
  side: string | null;
  goals: number;
  amount_due: number;
  amount_overridden: boolean;
  share_pct?: number | null;
  is_paid: boolean;
};

type DbMatch = {
  id: string;
  playedAtLocal: string;
  type: MatchType;
  opponent_name: string | null;
  side_a_name: string | null;
  side_b_name: string | null;
  venue: string | null;
  field_type: number;
  kit_id: string | null;
  season_id: string | null;
  goals_for: number;
  goals_against: number;
  opponent_own_goals: number;
  total_cost: number;
  cost_breakdown: unknown;
  rounding_step: number;
  note: string | null;
  mvp_participant_id: string | null;
  bank_account_id?: string | null;
  match_participants: DbParticipant[];
  lineups?: { id: string } | null;
};

/** Rebuild the sheet from a saved match (edit mode). */
export function sheetFromMatch(m: DbMatch): SheetState {
  const rows: Record<string, Row> = {};
  const order: string[] = [];
  let mvpKey: string | null = null;
  for (const p of m.match_participants) {
    const key = p.player_id ?? `guest:${p.id}`;
    rows[key] = {
      key,
      id: p.id,
      playerId: p.player_id,
      guestName: p.guest_name ?? "",
      side: p.side === "A" || p.side === "B" ? p.side : null,
      goals: p.goals,
      override: p.amount_overridden ? p.amount_due : null,
      sharePct: p.amount_overridden ? null : (p.share_pct ?? null),
      isPaid: p.is_paid,
    };
    order.push(key);
    if (m.mvp_participant_id === p.id) mvpKey = key;
  }
  const b = m.cost_breakdown as Partial<Breakdown> | null;
  const hasBreakdown = !!b && ["pitch", "water", "referee", "other"].some((k) => typeof b[k as keyof Breakdown] === "number");
  const step = [1, 1000, 5000, 10000].includes(m.rounding_step) ? (m.rounding_step as 1 | 1000 | 5000 | 10000) : 1000;

  return {
    id: m.id,
    playedAt: m.playedAtLocal,
    type: m.type,
    opponentName: m.opponent_name ?? "",
    sideAName: m.side_a_name ?? "",
    sideBName: m.side_b_name ?? "",
    venue: m.venue ?? "",
    fieldType: m.field_type === 5 || m.field_type === 11 ? m.field_type : 7,
    kitId: m.kit_id ?? "",
    seasonId: m.season_id ?? "",
    goalsFor: m.goals_for,
    goalsAgainst: m.goals_against,
    opponentOwnGoals: m.opponent_own_goals,
    totalCost: m.total_cost,
    breakdown: hasBreakdown
      ? { pitch: b?.pitch ?? 0, water: b?.water ?? 0, referee: b?.referee ?? 0, other: b?.other ?? 0 }
      : null,
    roundingStep: step,
    note: m.note ?? "",
    mvpKey,
    rows,
    order,
    lineupId: m.lineups?.id ?? null,
    bankAccountId: m.bank_account_id ?? "",
  };
}
