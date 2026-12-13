/**
 * Split the match cost between participants (docs/PLAN.md section 7).
 *
 *   fixed   = sum of amounts set by hand (overrides, incl. "Miễn" = 0)
 *   shares  = everyone else's weight: 1 for a full share, 0,5 / 0,75 / 0,8
 *             for someone paying 50% / 75% / 80% of it
 *   base    = (total - fixed) / shares
 *   per     = ceil(base / step) * step       (step = 1 means no rounding)
 *   partial = ceil(per * share / step) * step
 *   surplus = collected - total              (> 0 surplus, < 0 shortfall)
 *
 * Someone at 50% therefore always pays half of what a full share pays, even
 * after the total or the attendance changes.
 * Edge cases: nobody shares -> nothing to split; total - fixed < 0 -> per = 0 + warning.
 * Guests are participants like everyone else.
 */

/** Partial shares offered on the match sheet, in percent of a full share. */
export const SHARE_OPTIONS = [50, 75, 80] as const;

export type SplitPerson = {
  id: string;
  /** Fixed amount set by hand; wins over `share`. */
  override?: number | null;
  /** Percent of a full share (1–99); anything else counts as a full share. */
  share?: number | null;
};

const sharePct = (share: number | null | undefined) =>
  share !== null && share !== undefined && Number.isInteger(share) && share > 0 && share < 100 ? share : 100;

export type SplitWarning = "none" | "noParticipants" | "allOverridden" | "overridesExceedTotal" | "shortfall";

export type SplitResult = {
  perPerson: number;
  amounts: Record<string, number>;
  fixed: number;
  splitCount: number;
  collected: number;
  surplus: number;
  warning: SplitWarning;
};

export function splitCost({
  total,
  step,
  people,
}: {
  total: number;
  step: number;
  people: SplitPerson[];
}): SplitResult {
  const safeTotal = Math.max(0, Math.round(total));
  const safeStep = Math.max(1, Math.round(step));
  const amounts: Record<string, number> = {};
  let fixed = 0;
  let splitCount = 0;
  let shares = 0; // in percent: a full share counts 100

  for (const p of people) {
    if (p.override !== null && p.override !== undefined) {
      const amount = Math.max(0, Math.round(p.override));
      amounts[p.id] = amount;
      fixed += amount;
    } else {
      splitCount++;
      shares += sharePct(p.share);
    }
  }

  const remaining = safeTotal - fixed;
  let perPerson = 0;
  if (splitCount > 0 && remaining > 0) {
    perPerson = Math.ceil((remaining * 100) / (shares * safeStep)) * safeStep;
  }
  let shared = 0;
  for (const p of people) {
    if (p.id in amounts) continue;
    const pct = sharePct(p.share);
    const amount = pct === 100 ? perPerson : Math.ceil((perPerson * pct) / (100 * safeStep)) * safeStep;
    amounts[p.id] = amount;
    shared += amount;
  }

  const collected = shared + fixed;
  const surplus = collected - safeTotal;

  let warning: SplitWarning = "none";
  if (people.length === 0) warning = "noParticipants";
  else if (remaining < 0) warning = "overridesExceedTotal";
  else if (splitCount === 0 && remaining > 0) warning = "allOverridden";
  else if (surplus < 0) warning = "shortfall";

  return { perPerson, amounts, fixed, splitCount, collected, surplus, warning };
}
