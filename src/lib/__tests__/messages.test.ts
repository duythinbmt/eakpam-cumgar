import { describe, expect, it } from "vitest";
import en from "../../../messages/en.json";
import vi from "../../../messages/vi.json";

function keys(obj: unknown, prefix = ""): string[] {
  if (typeof obj !== "object" || obj === null) return [prefix];
  return Object.entries(obj).flatMap(([k, v]) => keys(v, prefix ? `${prefix}.${k}` : k));
}

describe("messages", () => {
  it("vi.json and en.json have exactly the same keys", () => {
    expect(keys(en).sort()).toEqual(keys(vi).sort());
  });

  it("has no empty strings", () => {
    for (const [name, dict] of Object.entries({ vi, en })) {
      const empty = keys(dict).filter((k) => {
        const value = k.split(".").reduce<unknown>((o, p) => (o as Record<string, unknown>)[p], dict);
        return typeof value === "string" && value.trim() === "";
      });
      expect(empty, `${name} has empty strings`).toEqual([]);
    }
  });
});
