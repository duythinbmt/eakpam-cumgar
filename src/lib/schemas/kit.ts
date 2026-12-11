import { z } from "zod";
import { hexColor, requiredText, text } from "./common";

export const KIT_KINDS = ["home", "away", "training", "tournament", "other"] as const;
export const KIT_PATTERNS = ["plain", "stripes", "hoops", "halves", "sash"] as const;

export const kitSchema = z.object({
  name: requiredText(40),
  kind: z.enum(KIT_KINDS),
  seasonLabel: text(20),
  primaryColor: hexColor,
  secondaryColor: hexColor,
  numberColor: hexColor,
  pattern: z.enum(KIT_PATTERNS),
  description: text(500),
  sortOrder: z.number().int().min(0, "outOfRange").max(999, "outOfRange"),
  isDefault: z.boolean(),
});

export type KitInput = z.input<typeof kitSchema>;
