import { z } from "zod";

/**
 * Form values stay strings (what inputs produce); schemas validate and
 * transform them. The same schema runs in the browser (react-hook-form) and
 * in the Server Action. Error messages are keys under "errors" in messages/*.json.
 */
export const text = (max: number) => z.string().trim().max(max, "tooLong");
export const requiredText = (max: number) => text(max).min(1, "required");

/** "" -> null, otherwise an integer within [min, max]. */
export const optionalInt = (min: number, max: number) =>
  z
    .string()
    .trim()
    .refine((v) => v === "" || (/^\d+$/.test(v) && Number(v) >= min && Number(v) <= max), "outOfRange")
    .transform((v) => (v === "" ? null : Number(v)));

export const isoDate = z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, "invalidDate");
export const optionalIsoDate = z
  .string()
  .trim()
  .refine((v) => v === "" || /^\d{4}-\d{2}-\d{2}$/.test(v), "invalidDate")
  .transform((v) => (v === "" ? null : v));

export const hexColor = z.string().trim().regex(/^#[0-9a-fA-F]{6}$/, "invalidColor");

export const emptyToNull = (v: string) => (v === "" ? null : v);

export const uuid = z.uuid("invalid");
