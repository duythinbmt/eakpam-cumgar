import { describe, expect, it } from "vitest";
import { groupKitsBySeason } from "@/lib/kits";
import { announcementSchema } from "@/lib/schemas/announcement";
import { kitSchema } from "@/lib/schemas/kit";
import { teamKit } from "@/lib/team-kit";

describe("groupKitsBySeason", () => {
  it("puts the newest season first, numbers compared as numbers, no season last", () => {
    const kits = [
      { id: "a", seasonLabel: "2025" },
      { id: "b", seasonLabel: null },
      { id: "c", seasonLabel: "2026" },
      { id: "d", seasonLabel: " 2026 " },
      { id: "e", seasonLabel: "" },
      { id: "f", seasonLabel: "2025-2" },
    ];
    expect(groupKitsBySeason(kits).map((g) => [g.season, g.kits.map((k) => k.id)])).toEqual([
      ["2026", ["c", "d"]],
      ["2025-2", ["f"]],
      ["2025", ["a"]],
      [null, ["b", "e"]],
    ]);
  });

  it("returns nothing for no kits", () => {
    expect(groupKitsBySeason([])).toEqual([]);
  });
});

describe("kitSchema", () => {
  const valid = {
    name: " Áo sân nhà ",
    kind: "home",
    seasonLabel: "2026",
    primaryColor: "#B5452A",
    secondaryColor: "#f4ecdf",
    numberColor: "#FFFFFF",
    pattern: "stripes",
    description: "",
    sortOrder: 0,
    isDefault: true,
  };

  it("accepts a kit and trims the name", () => {
    expect(kitSchema.parse(valid).name).toBe("Áo sân nhà");
  });

  it("rejects bad colours, patterns and orders", () => {
    expect(kitSchema.safeParse({ ...valid, primaryColor: "red" }).success).toBe(false);
    expect(kitSchema.safeParse({ ...valid, pattern: "checks" }).success).toBe(false);
    expect(kitSchema.safeParse({ ...valid, sortOrder: -1 }).success).toBe(false);
    expect(kitSchema.safeParse({ ...valid, name: "  " }).success).toBe(false);
  });
});

describe("announcementSchema", () => {
  it("needs a title and caps the body", () => {
    expect(announcementSchema.safeParse({ title: "Lịch đá", body: "", isPinned: true }).success).toBe(true);
    expect(announcementSchema.safeParse({ title: " ", body: "", isPinned: false }).success).toBe(false);
    expect(announcementSchema.safeParse({ title: "x", body: "a".repeat(2001), isPinned: false }).success).toBe(false);
  });
});

describe("teamKit", () => {
  it("uses the default kit when there is one, else a plain shirt in team colours", () => {
    const defaultKit = { primary: "#111111", secondary: "#222222", numberColor: "#333333", pattern: "hoops" as const };
    expect(teamKit({ primaryColor: "#B5452A", secondaryColor: "#F4ECDF", defaultKit })).toBe(defaultKit);
    expect(teamKit({ primaryColor: "#123456", secondaryColor: null })).toEqual({
      primary: "#123456",
      secondary: "#F4ECDF",
      numberColor: "#FFFDF7",
      pattern: "plain",
    });
    expect(teamKit(null).primary).toBe("#B5452A");
  });
});
