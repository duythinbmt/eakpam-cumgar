import { describe, expect, it } from "vitest";
import { safeNextPath } from "@/lib/redirect";

describe("safeNextPath", () => {
  it("keeps internal paths", () => {
    expect(safeNextPath("/admin/eakpam-cumgar?x=1")).toBe("/admin/eakpam-cumgar?x=1");
  });
  it("rejects external and protocol-relative URLs", () => {
    expect(safeNextPath("https://evil.com")).toBe("/admin");
    expect(safeNextPath("//evil.com")).toBe("/admin");
    expect(safeNextPath("/\\evil.com")).toBe("/admin");
  });
  it("falls back when empty", () => {
    expect(safeNextPath(null, "/")).toBe("/");
  });
});
