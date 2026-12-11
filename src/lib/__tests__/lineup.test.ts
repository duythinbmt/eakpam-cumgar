import { describe, expect, it } from "vitest";
import {
  boardPeople,
  changeFormation,
  emptyBoard,
  fromSlotRows,
  move,
  type Occupant,
  placedIds,
  setNumber,
  toSlotRows,
} from "@/lib/lineup";

const p = (id: string, number: number | null = null): Occupant => ({ playerId: id, guestName: null, number });
const roster = { kind: "roster" } as const;
const slot = (key: string) => ({ kind: "slot", key }) as const;
const bench = (index: number) => ({ kind: "bench", index }) as const;

/** 2-3-1 with GK=a, LCB=b, RCB=c, LM=d, CM=e, RM=f, ST=g. */
function full7() {
  let b = emptyBoard("2-3-1");
  ["GK", "LCB", "RCB", "LM", "CM", "RM", "ST"].forEach((key, i) => {
    b = move(b, roster, slot(key), p("abcdefg"[i]));
  });
  return b;
}

describe("move", () => {
  it("places a roster player on an empty slot", () => {
    const b = move(emptyBoard("2-3-1"), roster, slot("ST"), p("x", 9));
    expect(b.slots.ST).toEqual(p("x", 9));
  });

  it("moves (not copies) a roster player who is already on the board", () => {
    let b = move(emptyBoard("2-3-1"), roster, slot("ST"), p("x"));
    b = move(b, roster, slot("CM"), p("x"));
    expect(b.slots.ST).toBeNull();
    expect(b.slots.CM?.playerId).toBe("x");
    expect([...placedIds(b)]).toEqual(["p:x"]);
  });

  it("sends the player displaced by a roster drop to the bench", () => {
    let b = move(emptyBoard("2-3-1"), roster, slot("ST"), p("x"));
    b = move(b, roster, slot("ST"), p("y"));
    expect(b.slots.ST?.playerId).toBe("y");
    expect(b.bench.map((o) => o.playerId)).toEqual(["x"]);
  });

  it("swaps two slots", () => {
    const b = move(full7(), slot("GK"), slot("ST"));
    expect(b.slots.GK?.playerId).toBe("g");
    expect(b.slots.ST?.playerId).toBe("a");
  });

  it("moves a slot to an empty slot", () => {
    let b = move(emptyBoard("2-3-1"), roster, slot("ST"), p("x"));
    b = move(b, slot("ST"), slot("CM"));
    expect(b.slots.ST).toBeNull();
    expect(b.slots.CM?.playerId).toBe("x");
  });

  it("swaps a bench player with a field player in place", () => {
    let b = full7();
    b = move(b, roster, bench(0), p("s1"));
    b = move(b, roster, bench(1), p("s2"));
    b = move(b, bench(0), slot("ST"));
    expect(b.slots.ST?.playerId).toBe("s1");
    expect(b.bench.map((o) => o.playerId)).toEqual(["g", "s2"]);
  });

  it("drags a slot to the bench and back to the roster", () => {
    let b = move(full7(), slot("CM"), bench(99));
    expect(b.slots.CM).toBeNull();
    expect(b.bench.map((o) => o.playerId)).toEqual(["e"]);
    b = move(b, bench(0), roster);
    expect(b.bench).toEqual([]);
    expect(placedIds(b).has("p:e")).toBe(false);
  });

  it("reorders the bench", () => {
    let b = emptyBoard("1-2-1");
    for (const id of ["a", "b", "c"]) b = move(b, roster, bench(99), p(id));
    b = move(b, bench(0), bench(3));
    expect(b.bench.map((o) => o.playerId)).toEqual(["b", "c", "a"]);
  });

  it("ignores unknown slots and no-op moves", () => {
    const b = full7();
    expect(move(b, roster, slot("LB"), p("z"))).toBe(b);
    expect(move(b, slot("GK"), slot("GK"))).toBe(b);
    expect(move(b, slot("XX"), slot("GK"))).toBe(b);
  });
});

describe("changeFormation", () => {
  it("keeps players in slot order within the same pitch size", () => {
    const b = changeFormation(full7(), "3-2-1");
    expect(b.formation).toBe("3-2-1");
    expect(["GK", "LCB", "CB", "RCB", "LCM", "RCM", "ST"].map((k) => b.slots[k]?.playerId)).toEqual([..."abcdefg"]);
    expect(b.bench).toEqual([]);
  });

  it("sends the overflow to the bench, ahead of the existing bench", () => {
    let b = move(full7(), roster, bench(0), p("s1"));
    b = changeFormation(b, "2-1-1");
    expect(b.fieldType).toBe(5);
    expect(["GK", "LCB", "RCB", "CM", "ST"].map((k) => b.slots[k]?.playerId)).toEqual([..."abcde"]);
    expect(b.bench.map((o) => o.playerId)).toEqual(["f", "g", "s1"]);
  });

  it("maps slot n to slot n, leaving empty slots empty", () => {
    let b = move(emptyBoard("4-3-3"), roster, slot("ST"), p("x"));
    b = move(b, roster, slot("GK"), p("g"));
    b = changeFormation(b, "4-4-2");
    expect(b.slots.GK?.playerId).toBe("g");
    expect(b.slots.LST?.playerId).toBe("x");
    expect(Object.values(b.slots).filter(Boolean)).toHaveLength(2);
  });
});

describe("setNumber", () => {
  const players = [
    { id: "ten", number: 10, status: "active" as const },
    { id: "old", number: 7, status: "left" as const },
  ];

  it("matches an active player wearing that number", () => {
    const b = setNumber(emptyBoard("2-3-1"), "ST", 10, players);
    expect(b.slots.ST).toEqual(p("ten", 10));
  });

  it("keeps only the number when no active player wears it", () => {
    const b = setNumber(emptyBoard("2-3-1"), "ST", 7, players);
    expect(b.slots.ST).toEqual({ playerId: null, guestName: null, number: 7 });
  });

  it("moves the matched player if already placed, and clears with null", () => {
    let b = setNumber(emptyBoard("2-3-1"), "ST", 10, players);
    b = setNumber(b, "CM", 10, players);
    expect(b.slots.ST).toBeNull();
    expect(b.slots.CM?.playerId).toBe("ten");
    expect(setNumber(b, "CM", null, players).slots.CM).toBeNull();
  });
});

describe("slot rows", () => {
  it("round-trips field and bench through lineup_slots rows", () => {
    let b = move(full7(), roster, bench(0), { playerId: null, guestName: "Khách Tú", number: 99 });
    b = setNumber(b, "ST", 23, []);
    const rows = toSlotRows(b);
    // ST's player (g) was displaced by the number-only entry and went to the bench.
    expect(rows).toHaveLength(9);
    expect(rows.find((r) => r.slot_key === "ST")).toMatchObject({ player_id: null, jersey_number: 23 });
    expect(rows.find((r) => r.slot_key === "BENCH-2")?.player_id).toBe("g");
    expect(rows.find((r) => r.slot_key === "BENCH-1")).toEqual({ slot_key: "BENCH-1", is_bench: true, player_id: null, guest_name: "Khách Tú", jersey_number: 99 });
    expect(fromSlotRows("2-3-1", rows)).toEqual(b);
  });

  it("keeps rows from another formation on the bench, in bench order", () => {
    const b = fromSlotRows("2-3-1", [
      { slot_key: "BENCH-2", is_bench: true, player_id: "z", guest_name: null, jersey_number: null },
      { slot_key: "LB", is_bench: false, player_id: "y", guest_name: null, jersey_number: null },
      { slot_key: "BENCH-1", is_bench: true, player_id: "x", guest_name: null, jersey_number: null },
      { slot_key: "GK", is_bench: false, player_id: "g", guest_name: null, jersey_number: 1 },
    ]);
    expect(b.slots.GK?.playerId).toBe("g");
    expect(b.bench.map((o) => o.playerId)).toEqual(["x", "z", "y"]);
  });

  it("lists everyone on a lineup once, field first, without number-only slots", () => {
    expect(
      boardPeople([
        { slot_key: "BENCH-1", is_bench: true, player_id: null, guest_name: " Tú ", jersey_number: null },
        { slot_key: "GK", is_bench: false, player_id: "g", guest_name: null, jersey_number: 1 },
        { slot_key: "ST", is_bench: false, player_id: null, guest_name: null, jersey_number: 9 },
        { slot_key: "BENCH-2", is_bench: true, player_id: "g", guest_name: null, jersey_number: 1 },
      ]),
    ).toEqual([
      { playerId: "g", guestName: null },
      { playerId: null, guestName: "Tú" },
    ]);
  });
});
