import { describe, expect, it } from "vitest";
import { SHARE_OPTIONS, splitCost } from "@/lib/billing";

const people = (n: number, overrides: Record<number, number | null> = {}) =>
  Array.from({ length: n }, (_, i) => ({ id: `p${i}`, override: overrides[i] ?? null }));

describe("splitCost", () => {
  it("splits evenly and rounds up to the step", () => {
    const r = splitCost({ total: 1_260_000, step: 1000, people: people(13) });
    // 1.260.000 / 13 = 96.923,07 -> 97.000
    expect(r.perPerson).toBe(97_000);
    expect(r.collected).toBe(1_261_000);
    expect(r.surplus).toBe(1_000);
    expect(r.warning).toBe("none");
    expect(Object.values(r.amounts).every((a) => a === 97_000)).toBe(true);
  });

  it("supports the 5.000 and 10.000 steps", () => {
    expect(splitCost({ total: 1_000_000, step: 5000, people: people(7) }).perPerson).toBe(145_000);
    expect(splitCost({ total: 1_000_000, step: 10000, people: people(7) }).perPerson).toBe(150_000);
  });

  it("step = 1 means no rounding (still whole đồng)", () => {
    const r = splitCost({ total: 1_000_000, step: 1, people: people(3) });
    expect(r.perPerson).toBe(333_334);
    expect(r.surplus).toBe(2);
  });

  it("exact division gives no surplus", () => {
    const r = splitCost({ total: 1_400_000, step: 1000, people: people(14) });
    expect(r.perPerson).toBe(100_000);
    expect(r.surplus).toBe(0);
  });

  it("overrides are fixed and the rest is split among the others", () => {
    // p0 is exempt ("Miễn"), p1 pays 50.000 by hand.
    const r = splitCost({ total: 1_000_000, step: 1000, people: people(10, { 0: 0, 1: 50_000 }) });
    expect(r.fixed).toBe(50_000);
    expect(r.splitCount).toBe(8);
    expect(r.perPerson).toBe(119_000); // 950.000 / 8 = 118.750 -> 119.000
    expect(r.amounts.p0).toBe(0);
    expect(r.amounts.p1).toBe(50_000);
    expect(r.amounts.p2).toBe(119_000);
    expect(r.collected).toBe(1_002_000);
  });

  it("zero participants: nothing to split", () => {
    const r = splitCost({ total: 500_000, step: 1000, people: [] });
    expect(r.perPerson).toBe(0);
    expect(r.collected).toBe(0);
    expect(r.surplus).toBe(-500_000);
    expect(r.warning).toBe("noParticipants");
  });

  it("overrides exceeding the total: per = 0 and a warning", () => {
    const r = splitCost({ total: 200_000, step: 1000, people: people(4, { 0: 150_000, 1: 100_000 }) });
    expect(r.perPerson).toBe(0);
    expect(r.amounts.p2).toBe(0);
    expect(r.surplus).toBe(50_000);
    expect(r.warning).toBe("overridesExceedTotal");
  });

  it("everyone overridden but below the total: shortfall warning", () => {
    const r = splitCost({ total: 300_000, step: 1000, people: people(2, { 0: 100_000, 1: 100_000 }) });
    expect(r.splitCount).toBe(0);
    expect(r.surplus).toBe(-100_000);
    expect(r.warning).toBe("allOverridden");
  });

  it("guests are split like members", () => {
    const r = splitCost({
      total: 900_000,
      step: 1000,
      people: [{ id: "member-1" }, { id: "member-2" }, { id: "guest:Tâm" }],
    });
    expect(r.amounts["guest:Tâm"]).toBe(300_000);
  });

  it("zero total: everyone pays 0", () => {
    const r = splitCost({ total: 0, step: 1000, people: people(5) });
    expect(r.perPerson).toBe(0);
    expect(r.surplus).toBe(0);
    expect(r.warning).toBe("none");
  });

  it("ignores negative / fractional inputs safely", () => {
    const r = splitCost({ total: 100_000.6, step: 0, people: people(2, { 0: -5 }) });
    expect(r.amounts.p0).toBe(0);
    expect(r.perPerson).toBe(100_001);
  });
});

describe("splitCost with partial shares", () => {
  it("someone at 50% pays exactly half the full share", () => {
    // 9 full + 1 half = 9.5 shares: 1.000.000 / 9,5 = 105.263 -> 106.000; half = 53.000.
    const r = splitCost({
      total: 1_000_000,
      step: 1000,
      people: [...people(9), { id: "half", share: 50 }],
    });
    expect(r.perPerson).toBe(106_000);
    expect(r.amounts.half).toBe(53_000);
    expect(r.amounts.p0).toBe(106_000);
    expect(r.collected).toBe(1_007_000);
    expect(r.splitCount).toBe(10);
  });

  it("75% and 80% are rounded up to the step", () => {
    // 4 full + 75% + 80% = 5,55 shares: 600.000 / 5,55 = 108.108 -> 109.000.
    const r = splitCost({
      total: 600_000,
      step: 1000,
      people: [...people(4), { id: "a", share: 75 }, { id: "b", share: 80 }],
    });
    expect(r.perPerson).toBe(109_000);
    expect(r.amounts.a).toBe(82_000); // 81.750 -> 82.000
    expect(r.amounts.b).toBe(88_000); // 87.200 -> 88.000
    expect(r.surplus).toBe(r.collected - 600_000);
    expect(r.surplus).toBeGreaterThanOrEqual(0);
  });

  it("an exact split stays exact", () => {
    // 2 full + 1 half = 2,5 shares: 500.000 / 2,5 = 200.000.
    const r = splitCost({ total: 500_000, step: 1000, people: [...people(2), { id: "h", share: 50 }] });
    expect(r.perPerson).toBe(200_000);
    expect(r.amounts.h).toBe(100_000);
    expect(r.surplus).toBe(0);
  });

  it("a fixed amount wins over a share", () => {
    const r = splitCost({ total: 300_000, step: 1000, people: [...people(2), { id: "x", share: 50, override: 0 }] });
    expect(r.amounts.x).toBe(0);
    expect(r.perPerson).toBe(150_000);
  });

  it("treats out-of-range shares as a full share", () => {
    const r = splitCost({ total: 300_000, step: 1000, people: [...people(2), { id: "x", share: 0 }, { id: "y", share: 250 }] });
    expect(r.amounts.x).toBe(75_000);
    expect(r.amounts.y).toBe(75_000);
  });

  it("offers 50, 75 and 80 percent", () => {
    expect(SHARE_OPTIONS).toEqual([50, 75, 80]);
  });
});
