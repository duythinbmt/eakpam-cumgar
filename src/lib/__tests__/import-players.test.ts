import { describe, expect, it } from "vitest";
import { parseDate, parseFoot, parsePlayerRows, parsePosition } from "@/lib/import-players";

const today = "2026-12-11";

describe("parsePlayerRows", () => {
  it("parses tab-separated rows and skips a header row", () => {
    const text = [
      "Tên\tTên thi đấu\tSố áo\tNăm sinh\tVị trí\tChân thuận\tNgày gia nhập",
      "Nguyễn Văn Ưng\tƯng\t10\t2000\tTiền vệ\tPhải\t01/03/2024",
      "Y Bhin Êban\t\t1\t1994\tGK\tTrái\t",
    ].join("\n");
    const rows = parsePlayerRows(text, { today });
    expect(rows).toHaveLength(2);
    expect(rows[0].errors).toEqual([]);
    expect(rows[0].input).toMatchObject({
      fullName: "Nguyễn Văn Ưng",
      displayName: "Ưng",
      jerseyNumber: "10",
      position: "MF",
      foot: "right",
      joinedOn: "2024-03-01",
    });
    expect(rows[1].input).toMatchObject({ position: "GK", foot: "left", joinedOn: today });
  });

  it("reads an optional 8th column as the origin", () => {
    const rows = parsePlayerRows("Văn Duy\t\t94\t2002\tMF\tPhải\t\t Buôn Ma Thuột \nA\t\t7", { today });
    expect(rows[0].errors).toEqual([]);
    expect(rows[0].input.origin).toBe("Buôn Ma Thuột");
    expect(rows[1].input.origin).toBe("");
  });

  it("rejects an origin longer than 60 characters", () => {
    const rows = parsePlayerRows(`A\t\t\t\t\t\t\t${"x".repeat(61)}`, { today });
    expect(rows[0].errors).toContain("tooLong");
  });

  it("handles Windows line endings and blank lines", () => {
    const rows = parsePlayerRows("A\t\t7\r\n\r\nB\t\t8\r\n", { today });
    expect(rows.map((r) => r.input.fullName)).toEqual(["A", "B"]);
  });

  it("reports invalid values per row", () => {
    const rows = parsePlayerRows("\t\t120\t1800\tthủ thành\tbàn tay\t31/02/2024", { today });
    expect(rows[0].errors).toEqual(
      expect.arrayContaining(["badPosition", "badFoot", "invalidDate", "required", "outOfRange"]),
    );
  });

  it("flags jersey numbers already taken or repeated in the paste", () => {
    const rows = parsePlayerRows("A\t\t10\nB\t\t9\nC\t\t9", { today, takenNumbers: new Set([10]) });
    expect(rows[0].errors).toContain("jerseyTaken");
    expect(rows[1].errors).toEqual([]);
    expect(rows[2].errors).toContain("jerseyDuplicateInPaste");
  });
});

describe("field parsers", () => {
  it("parses positions in Vietnamese, English and codes", () => {
    expect(parsePosition("Hậu vệ")).toBe("DF");
    expect(parsePosition("forward")).toBe("FW");
    expect(parsePosition("")).toBe("");
    expect(parsePosition("libero")).toBeUndefined();
  });
  it("parses feet", () => {
    expect(parseFoot("Chân trái")).toBe("left");
    expect(parseFoot("Hai chân")).toBe("both");
  });
  it("parses dates and rejects impossible ones", () => {
    expect(parseDate("5/9/2025", today)).toBe("2025-09-05");
    expect(parseDate("2025-09-05", today)).toBe("2025-09-05");
    expect(parseDate("30/02/2025", today)).toBeUndefined();
    expect(parseDate("", today)).toBe(today);
  });
});
