import { describe, expect, it } from "vitest";
import { halfShare, splitCost } from "@/lib/billing";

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

describe("halfShare", () => {
  it("is half of the share, rounded up to the step", () => {
    expect(halfShare(97_000, 1000)).toBe(49_000);
    expect(halfShare(100_000, 5000)).toBe(50_000);
    expect(halfShare(0, 1000)).toBe(0);
  });
});
