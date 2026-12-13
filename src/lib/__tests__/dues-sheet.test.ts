import { describe, expect, it } from "vitest";
import { buildDuesSheet } from "../dues-sheet";

const p = (name: string, amount: number, isPaid: boolean, number: number | null = null) => ({ name, amount, isPaid, number, isGuest: false });

describe("buildDuesSheet", () => {
  it("puts unpaid first, then paid, then exempt, each by name", () => {
    const sheet = buildDuesSheet([p("Tú", 100, true), p("Bình", 100, false), p("An", 0, false), p("Anh", 100, false), p("Cường", 100, true)]);
    expect(sheet.rows.map((r) => [r.name, r.status])).toEqual([
      ["Anh", "unpaid"],
      ["Bình", "unpaid"],
      ["Cường", "paid"],
      ["Tú", "paid"],
      ["An", "exempt"],
    ]);
  });

  it("counts payers and money, exempt people excluded", () => {
    const sheet = buildDuesSheet([p("A", 120, true), p("B", 120, false), p("C", 60, false), p("D", 0, true)]);
    expect(sheet).toMatchObject({ payers: 3, paidCount: 1, total: 300, collected: 120, outstanding: 180 });
  });

  it("gives the common amount only when every payer owes the same", () => {
    expect(buildDuesSheet([p("A", 100, false), p("B", 100, true), p("C", 0, false)]).perPerson).toBe(100);
    expect(buildDuesSheet([p("A", 100, false), p("B", 50, false)]).perPerson).toBeNull();
    expect(buildDuesSheet([p("A", 0, false)]).perPerson).toBeNull();
  });
});
