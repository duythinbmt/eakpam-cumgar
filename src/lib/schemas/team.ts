import { z } from "zod";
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
  defaultFieldType: z.enum(FIELD_TYPES),
  defaultKitId: z.string().trim(),
  roundingStep: z.enum(ROUNDING_STEPS),
});

export type TeamSettingsInput = z.input<typeof teamSettingsSchema>;
export type TeamSettings = z.output<typeof teamSettingsSchema>;
