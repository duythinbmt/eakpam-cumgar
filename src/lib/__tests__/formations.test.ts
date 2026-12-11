import { describe, expect, it } from "vitest";
import en from "../../../messages/en.json";
import vi from "../../../messages/vi.json";
import {
  defaultFormation,
  FORMATION_IDS,
  FORMATIONS,
  formationsFor,
  isFormationId,
  SLOT_POSITIONS,
  slotHeat,
} from "@/lib/formations";

const SIZE = { 5: 5, 7: 7, 11: 11 } as const;

describe("formations", () => {
  it("defines the 6 formations of the plan", () => {
    expect(FORMATION_IDS.sort()).toEqual(["1-2-1", "2-1-1", "2-3-1", "3-2-1", "4-3-3", "4-4-2"]);
    expect(formationsFor(5).map((f) => f.id)).toEqual(["1-2-1", "2-1-1"]);
    expect(formationsFor(7).map((f) => f.id)).toEqual(["2-3-1", "3-2-1"]);
    expect(formationsFor(11).map((f) => f.id)).toEqual(["4-3-3", "4-4-2"]);
    expect(defaultFormation(7)).toBe("2-3-1");
  });

  it.each(FORMATION_IDS)("%s has as many slots as players on its pitch (5, 7, 11)", (id) => {
    const f = FORMATIONS[id];
    expect(f.slots).toHaveLength(SIZE[f.fieldType]);
  });

  it.each(FORMATION_IDS)("%s has unique slot keys and exactly one goalkeeper", (id) => {
    const keys = FORMATIONS[id].slots.map((s) => s.key);
    expect(new Set(keys).size).toBe(keys.length);
    expect(FORMATIONS[id].slots.filter((s) => s.group === "GK").map((s) => s.key)).toEqual(["GK"]);
    expect(FORMATIONS[id].slots[0].key).toBe("GK");
  });

  it.each(FORMATION_IDS)("%s keeps coordinates on the pitch with no two slots on top of each other", (id) => {
    const slots = FORMATIONS[id].slots;
    for (const s of slots) {
      expect(s.x).toBeGreaterThanOrEqual(5);
      expect(s.x).toBeLessThanOrEqual(95);
      expect(s.y).toBeGreaterThanOrEqual(5);
      expect(s.y).toBeLessThanOrEqual(95);
    }
    for (const a of slots)
      for (const b of slots)
        if (a !== b) expect(Math.hypot(a.x - b.x, a.y - b.y), `${a.key}/${b.key}`).toBeGreaterThan(12);
  });

  it("has a label for every slot in both languages", () => {
    for (const f of Object.values(FORMATIONS))
      for (const s of f.slots) {
        expect(vi.tactics.slots).toHaveProperty(s.labelKey);
        expect(en.tactics.slots).toHaveProperty(s.labelKey);
      }
  });

  it("validates formation ids", () => {
    expect(isFormationId("4-4-2")).toBe(true);
    expect(isFormationId("4-2-3-1")).toBe(false);
    expect(isFormationId(null)).toBe(false);
  });
});

describe("slotHeat", () => {
  it("averages a key's position across formations", () => {
    expect(SLOT_POSITIONS.GK.group).toBe("GK");
    expect(SLOT_POSITIONS.PIV).toEqual({ x: 50, y: 20, group: "FW" });
  });

  it("drops bench and unknown keys, ranks by count and scales to the max", () => {
    const heat = slotHeat([
      { slot_key: "ST", count: 4 },
      { slot_key: "BENCH-1", count: 9 },
      { slot_key: "LW", count: 2 },
      { slot_key: "XYZ", count: 3 },
    ]);
    expect(heat.map((h) => [h.key, h.count, h.share])).toEqual([
      ["ST", 4, 1],
      ["LW", 2, 0.5],
    ]);
  });

  it("returns nothing for a player never placed on a board", () => {
    expect(slotHeat([])).toEqual([]);
  });
});
