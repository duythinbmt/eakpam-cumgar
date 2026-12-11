import { z } from "zod";
import { isoDate, optionalIsoDate, requiredText } from "./common";

export const seasonSchema = z
  .object({
    name: requiredText(60),
    startsOn: isoDate,
    endsOn: optionalIsoDate,
  })
  .refine((s) => !s.endsOn || s.endsOn >= s.startsOn, { message: "endBeforeStart", path: ["endsOn"] });

export type SeasonInput = z.input<typeof seasonSchema>;
