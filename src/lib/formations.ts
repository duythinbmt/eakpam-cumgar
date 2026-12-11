/**
 * Tactical formations (docs/PLAN.md section 9).
 *
 * Coordinates are percentages on a portrait pitch: x = 0 left touchline,
 * 100 right touchline; y = 0 the opponent's goal line, 100 our own goal line.
 * The landscape board (desktop) rotates them so our goal sits on the left.
 * Slot labels live in messages under tactics.slots.<labelKey>.
 */

export type FieldType = 5 | 7 | 11;
export type FormationId = "1-2-1" | "2-1-1" | "2-3-1" | "3-2-1" | "4-3-3" | "4-4-2";
export type PositionGroup = "GK" | "DF" | "MF" | "FW";

export type FormationSlot = {
  key: string;
  labelKey: string;
  x: number;
  y: number;
  group: PositionGroup;
};

export type Formation = {
  id: FormationId;
  fieldType: FieldType;
  slots: FormationSlot[];
};

const s = (key: string, x: number, y: number, group: PositionGroup): FormationSlot => ({ key, labelKey: key, x, y, group });

export const FORMATIONS: Record<FormationId, Formation> = {
  "1-2-1": {
    id: "1-2-1",
    fieldType: 5,
    slots: [s("GK", 50, 90, "GK"), s("DF", 50, 68, "DF"), s("LW", 20, 45, "MF"), s("RW", 80, 45, "MF"), s("PIV", 50, 20, "FW")],
  },
  "2-1-1": {
    id: "2-1-1",
    fieldType: 5,
    slots: [s("GK", 50, 90, "GK"), s("LCB", 30, 68, "DF"), s("RCB", 70, 68, "DF"), s("CM", 50, 45, "MF"), s("ST", 50, 20, "FW")],
  },
  "2-3-1": {
    id: "2-3-1",
    fieldType: 7,
    slots: [
      s("GK", 50, 90, "GK"),
      s("LCB", 32, 72, "DF"),
      s("RCB", 68, 72, "DF"),
      s("LM", 16, 46, "MF"),
      s("CM", 50, 50, "MF"),
      s("RM", 84, 46, "MF"),
      s("ST", 50, 20, "FW"),
    ],
  },
  "3-2-1": {
    id: "3-2-1",
    fieldType: 7,
    slots: [
      s("GK", 50, 90, "GK"),
      s("LCB", 20, 70, "DF"),
      s("CB", 50, 73, "DF"),
      s("RCB", 80, 70, "DF"),
      s("LCM", 33, 46, "MF"),
      s("RCM", 67, 46, "MF"),
      s("ST", 50, 20, "FW"),
    ],
  },
  "4-3-3": {
    id: "4-3-3",
    fieldType: 11,
    slots: [
      s("GK", 50, 91, "GK"),
      s("LB", 13, 71, "DF"),
      s("LCB", 37, 76, "DF"),
      s("RCB", 63, 76, "DF"),
      s("RB", 87, 71, "DF"),
      s("LCM", 27, 51, "MF"),
      s("CM", 50, 55, "MF"),
      s("RCM", 73, 51, "MF"),
      s("LW", 17, 25, "FW"),
      s("ST", 50, 17, "FW"),
      s("RW", 83, 25, "FW"),
    ],
  },
  "4-4-2": {
    id: "4-4-2",
    fieldType: 11,
    slots: [
      s("GK", 50, 91, "GK"),
      s("LB", 13, 71, "DF"),
      s("LCB", 37, 76, "DF"),
      s("RCB", 63, 76, "DF"),
      s("RB", 87, 71, "DF"),
      s("LM", 13, 45, "MF"),
      s("LCM", 37, 50, "MF"),
      s("RCM", 63, 50, "MF"),
      s("RM", 87, 45, "MF"),
      s("LST", 36, 20, "FW"),
      s("RST", 64, 20, "FW"),
    ],
  },
};

export const FORMATION_IDS = Object.keys(FORMATIONS) as FormationId[];
export const FIELD_TYPES: FieldType[] = [5, 7, 11];

export function isFormationId(v: unknown): v is FormationId {
  return typeof v === "string" && v in FORMATIONS;
}

export function formationsFor(fieldType: FieldType): Formation[] {
  return FORMATION_IDS.map((id) => FORMATIONS[id]).filter((f) => f.fieldType === fieldType);
}

/** First formation of a field type (the board's default). */
export function defaultFormation(fieldType: FieldType): FormationId {
  return formationsFor(fieldType)[0].id;
}

/** Bench slots are stored as BENCH-1, BENCH-2… */
export const benchKey = (index: number) => `BENCH-${index + 1}`;
export const isBenchKey = (key: string) => /^BENCH-\d+$/.test(key);

/**
 * Average position of every slot key across all formations. Used to draw a
 * player's most-played slots on one generic pitch, whatever formation they
 * were played in.
 */
export const SLOT_POSITIONS: Record<string, { x: number; y: number; group: PositionGroup }> = (() => {
  const acc = new Map<string, { x: number; y: number; n: number; group: PositionGroup }>();
  for (const f of Object.values(FORMATIONS)) {
    for (const slot of f.slots) {
      const a = acc.get(slot.key) ?? { x: 0, y: 0, n: 0, group: slot.group };
      acc.set(slot.key, { x: a.x + slot.x, y: a.y + slot.y, n: a.n + 1, group: a.group });
    }
  }
  return Object.fromEntries(
    [...acc].map(([k, a]) => [k, { x: Math.round(a.x / a.n), y: Math.round(a.y / a.n), group: a.group }]),
  );
})();

export type HeatPoint = { key: string; x: number; y: number; count: number; share: number };

/**
 * Turn slot counts (from player_profile_stats.positions) into heat points:
 * unknown keys and bench entries are dropped; share = count / max count.
 */
export function slotHeat(positions: { slot_key: string; count: number }[]): HeatPoint[] {
  const merged = new Map<string, number>();
  for (const p of positions) {
    if (!SLOT_POSITIONS[p.slot_key] || p.count <= 0) continue;
    merged.set(p.slot_key, (merged.get(p.slot_key) ?? 0) + p.count);
  }
  const max = Math.max(0, ...merged.values());
  return [...merged]
    .map(([key, count]) => ({ key, ...SLOT_POSITIONS[key], count, share: max ? count / max : 0 }))
    .map(({ key, x, y, count, share }) => ({ key, x, y, count, share }))
    .sort((a, b) => b.count - a.count || a.key.localeCompare(b.key));
}
