import { z } from "zod";
import { isoDate, optionalInt, requiredText, text } from "./common";

export const POSITIONS = ["GK", "DF", "MF", "FW"] as const;
export const FEET = ["right", "left", "both"] as const;
export const PLAYER_STATUSES = ["active", "paused", "left"] as const;

export type Position = (typeof POSITIONS)[number];
export type Foot = (typeof FEET)[number];
export type PlayerStatus = (typeof PLAYER_STATUSES)[number];

export const playerSchema = z.object({
  fullName: requiredText(80),
  displayName: text(40),
  jerseyNumber: optionalInt(0, 99),
  birthYear: optionalInt(1940, 2025),
  origin: text(60),
  position: z.union([z.literal(""), z.enum(POSITIONS)]),
  foot: z.union([z.literal(""), z.enum(FEET)]),
  status: z.enum(PLAYER_STATUSES),
  joinedOn: isoDate,
});

export type PlayerInput = z.input<typeof playerSchema>;
export type PlayerValues = z.output<typeof playerSchema>;

/** Map validated form values to database columns. */
export function playerToRow(v: PlayerValues) {
  return {
    full_name: v.fullName,
    display_name: v.displayName || null,
    jersey_number: v.jerseyNumber,
    birth_year: v.birthYear,
    origin: v.origin || null,
    position: v.position || null,
    preferred_foot: v.foot || null,
    status: v.status,
    joined_on: v.joinedOn,
  };
}

export const MAX_IMPORT_ROWS = 100;
