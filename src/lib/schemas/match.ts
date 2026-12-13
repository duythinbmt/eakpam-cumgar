import { z } from "zod";
import { text } from "./common";

export const MATCH_TYPES = ["friendly", "internal", "tournament"] as const;
export type MatchType = (typeof MATCH_TYPES)[number];
export const MATCH_ROUNDING = [1, 1000, 5000, 10000] as const;

const optionalUuid = z.union([z.literal(""), z.uuid("invalid")]);
const count = (max: number) => z.number().int().min(0, "outOfRange").max(max, "outOfRange");
const money = z.number().int().min(0, "outOfRange").max(200_000_000, "outOfRange");

export const participantSchema = z
  .object({
    key: z.string().min(1).max(60),
    id: z.uuid().nullable(),
    playerId: z.uuid().nullable(),
    guestName: text(40),
    side: z.enum(["A", "B"]).nullable(),
    goals: count(30),
    override: money.nullable(),
    /** Percent of a full share (50/75/80); null or missing = full share. */
    sharePct: z.number().int().min(1, "outOfRange").max(99, "outOfRange").nullable().optional(),
    isPaid: z.boolean(),
  })
  .refine((p) => p.playerId !== null || p.guestName !== "", { message: "guestNameRequired", path: ["guestName"] });

export const matchSheetSchema = z
  .object({
    id: z.uuid().nullable(),
    playedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "invalidDate"),
    type: z.enum(MATCH_TYPES),
    opponentName: text(80),
    sideAName: text(30),
    sideBName: text(30),
    venue: text(80),
    fieldType: z.union([z.literal(5), z.literal(7), z.literal(11)]),
    kitId: optionalUuid,
    seasonId: optionalUuid,
    goalsFor: count(99),
    goalsAgainst: count(99),
    opponentOwnGoals: count(99),
    totalCost: money,
    breakdown: z.object({ pitch: money, water: money, referee: money, other: money }).nullable(),
    roundingStep: z.union([z.literal(1), z.literal(1000), z.literal(5000), z.literal(10000)]),
    note: text(500),
    mvpKey: z.string().nullable(),
    lineupId: z.uuid().nullable().optional(),
    bankAccountId: optionalUuid.optional(), // "" = the team's default account
    participants: z.array(participantSchema).min(1, "noParticipants").max(60, "tooMany"),
  })
  .refine(
    (m) => !m.breakdown || m.breakdown.pitch + m.breakdown.water + m.breakdown.referee + m.breakdown.other === m.totalCost,
    { message: "breakdownMismatch", path: ["totalCost"] },
  )
  .refine((m) => new Set(m.participants.map((p) => p.key)).size === m.participants.length, {
    message: "duplicate",
    path: ["participants"],
  });

export type MatchSheetInput = z.input<typeof matchSheetSchema>;
export type ParticipantInput = z.input<typeof participantSchema>;
