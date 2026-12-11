import type { z } from "zod";

/** Result of every admin Server Action. `error` is a key under "errors" in messages. */
export type ActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

export function ok(): ActionResult;
export function ok<T>(data: T): ActionResult<T>;
export function ok<T>(data?: T): ActionResult<T | undefined> {
  return { ok: true, data };
}

export function fail(error: string, fieldErrors?: Record<string, string>): { ok: false; error: string; fieldErrors?: Record<string, string> } {
  return { ok: false, error, fieldErrors };
}

export function fromZod(error: z.ZodError) {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_";
    fieldErrors[key] ??= issue.message;
  }
  return fail("invalid", fieldErrors);
}

/** Translate a Postgres / PostgREST error into a message key. */
export function dbErrorKey(error: { code?: string; message?: string; hint?: string | null; details?: string | null }) {
  if (error.hint === "last_owner") return "lastOwner";
  switch (error.code) {
    case "23505":
      if (error.message?.includes("players_unique_jersey")) return "jerseyTaken";
      if (error.message?.includes("team_admins_pkey")) return "adminExists";
      return "duplicate";
    case "23503":
      return "inUse";
    case "42501":
      return "forbidden";
    case "23514":
      return "invalid";
    default:
      return "unknown";
  }
}
