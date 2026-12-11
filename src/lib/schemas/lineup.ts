import { z } from "zod";
import { FORMATION_IDS, FORMATIONS, isBenchKey } from "@/lib/formations";
import { requiredText } from "./common";

const optionalUuid = z.union([z.literal(""), z.uuid("invalid")]);

export const slotRowSchema = z.object({
  slot_key: z.string().regex(/^([A-Z]{2,3}|BENCH-\d{1,2})$/, "invalid"),
  is_bench: z.boolean(),
  player_id: z.uuid().nullable(),
  guest_name: z.string().trim().max(40, "tooLong").nullable(),
  jersey_number: z.number().int().min(0, "outOfRange").max(999, "outOfRange").nullable(),
});

export const lineupSchema = z
  .object({
    id: z.uuid().nullable(),
    name: requiredText(60),
    fieldType: z.union([z.literal(5), z.literal(7), z.literal(11)]),
    formation: z.enum(FORMATION_IDS as [string, ...string[]]),
    kitId: optionalUuid,
    matchId: optionalUuid,
    isTemplate: z.boolean(),
    slots: z.array(slotRowSchema).max(40, "tooMany"),
  })
  .refine((l) => FORMATIONS[l.formation as keyof typeof FORMATIONS].fieldType === l.fieldType, {
    message: "invalid",
    path: ["formation"],
  })
  .refine(
    (l) => {
      const keys = new Set(FORMATIONS[l.formation as keyof typeof FORMATIONS].slots.map((s) => s.key));
      return l.slots.every((s) => (s.is_bench ? isBenchKey(s.slot_key) : keys.has(s.slot_key)));
    },
    { message: "invalid", path: ["slots"] },
  )
  .refine((l) => new Set(l.slots.map((s) => s.slot_key)).size === l.slots.length, { message: "duplicate", path: ["slots"] })
  .refine(
    (l) => {
      const ids = l.slots.flatMap((s) => (s.player_id ? [s.player_id] : []));
      return new Set(ids).size === ids.length;
    },
    { message: "duplicate", path: ["slots"] },
  )
  // A template is reusable, so it is never attached to a match.
  .refine((l) => !(l.isTemplate && l.matchId), { message: "invalid", path: ["matchId"] });

export type LineupInput = z.input<typeof lineupSchema>;
