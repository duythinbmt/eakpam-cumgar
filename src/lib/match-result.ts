export type MatchResult = "W" | "D" | "L";

/** Win/draw/loss from the team's point of view; internal matches have none. */
export function matchResult(type: string, goalsFor: number, goalsAgainst: number): MatchResult | null {
  if (type === "internal") return null;
  if (goalsFor > goalsAgainst) return "W";
  if (goalsFor < goalsAgainst) return "L";
  return "D";
}
