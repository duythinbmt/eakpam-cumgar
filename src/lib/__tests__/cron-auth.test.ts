import { describe, expect, it } from "vitest";
import { isAuthorizedCron } from "@/lib/cron-auth";

describe("isAuthorizedCron", () => {
  it("accepts only the exact bearer token", () => {
    expect(isAuthorizedCron("Bearer s3cret-value-123456", "s3cret-value-123456")).toBe(true);
    expect(isAuthorizedCron("Bearer s3cret-value-12345", "s3cret-value-123456")).toBe(false);
    expect(isAuthorizedCron("s3cret-value-123456", "s3cret-value-123456")).toBe(false);
    expect(isAuthorizedCron("bearer s3cret-value-123456", "s3cret-value-123456")).toBe(false);
  });

  it("rejects everything when no secret is configured", () => {
    expect(isAuthorizedCron("Bearer ", "")).toBe(false);
    expect(isAuthorizedCron("Bearer undefined", undefined)).toBe(false);
    expect(isAuthorizedCron(null, "x")).toBe(false);
  });
});
