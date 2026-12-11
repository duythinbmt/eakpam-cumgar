import { describe, expect, it } from "vitest";
import { formatVnd, parseMoney } from "@/lib/money";

describe("parseMoney", () => {
  it.each([
    ["450", 450_000],
    ["450k", 450_000],
    ["450K", 450_000],
    ["1tr2", 1_200_000],
    ["1tr25", 1_250_000],
    ["2tr", 2_000_000],
    ["1,5tr", 1_500_000],
    ["1.5tr", 1_500_000],
    ["1 triệu", 1_000_000],
    ["1.200.000", 1_200_000],
    ["1,200,000", 1_200_000],
    ["1200000", 1_200_000],
    ["97.000đ", 97_000],
    ["97.5k", 97_500],
    ["0", 0],
    ["1000", 1000],
    [" 300 k ", 300_000],
  ])("%s -> %d", (input, expected) => {
    expect(parseMoney(input)).toBe(expected);
  });

  it.each(["", "abc", "1.2.3", "1tr2.5", "-50", "12,34"])("rejects %j", (input) => {
    expect(parseMoney(input)).toBeNull();
  });
});

describe("formatVnd", () => {
  it("uses Vietnamese thousand separators and đ", () => {
    expect(formatVnd(97000)).toBe("97.000đ");
    expect(formatVnd(1250000)).toBe("1.250.000đ");
    expect(formatVnd(0)).toBe("0đ");
  });
});
