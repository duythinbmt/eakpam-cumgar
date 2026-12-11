import { z } from "zod";
import { BANK_BINS } from "@/lib/banks";
import { hexColor, optionalInt, requiredText, text } from "./common";

export const ROUNDING_STEPS = ["1", "1000", "5000", "10000"] as const;
export const FIELD_TYPES = ["5", "7", "11"] as const;

export const teamSettingsSchema = z.object({
  name: requiredText(60),
  shortName: text(20),
  motto: text(120),
  foundedYear: optionalInt(1900, 2100),
  homeCity: text(80),
  primaryColor: hexColor,
  secondaryColor: hexColor,
  bankBin: z.union([z.literal(""), z.enum(BANK_BINS)], { error: "invalid" }),
  bankAccountNo: z
    .string()
    .trim()
    .refine((v) => v === "" || /^[0-9]{6,20}$/.test(v), "invalidAccount"),
  // VietQR shows the account holder in capitals without diacritics.
  bankAccountName: text(50).transform((v) => v.toUpperCase()),
  defaultFieldType: z.enum(FIELD_TYPES),
  defaultKitId: z.string().trim(),
  roundingStep: z.enum(ROUNDING_STEPS),
});

export type TeamSettingsInput = z.input<typeof teamSettingsSchema>;
export type TeamSettings = z.output<typeof teamSettingsSchema>;
