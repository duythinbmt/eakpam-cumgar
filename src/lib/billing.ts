/**
 * Split the match cost between participants (docs/PLAN.md section 7).
 *
 *   fixed   = sum of amounts set by hand (overrides, incl. "Miễn" = 0)
 *   n       = participants without an override
 *   base    = (total - fixed) / n
 *   per     = ceil(base / step) * step       (step = 1 means no rounding)
 *   surplus = per * n + fixed - total        (> 0 surplus, < 0 shortfall)
 *
 * Edge cases: n = 0 -> nothing to split; total - fixed < 0 -> per = 0 + warning.
 * Guests are participants like everyone else.
 */

export type SplitPerson = { id: string; override?: number | null };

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

  for (const p of people) {
    if (p.override !== null && p.override !== undefined) {
      const amount = Math.max(0, Math.round(p.override));
      amounts[p.id] = amount;
      fixed += amount;
    } else {
      splitCount++;
    }
  }

  const remaining = safeTotal - fixed;
  let perPerson = 0;
  if (splitCount > 0 && remaining > 0) {
    perPerson = Math.ceil(remaining / splitCount / safeStep) * safeStep;
  }
  for (const p of people) {
    if (!(p.id in amounts)) amounts[p.id] = perPerson;
  }

  const collected = perPerson * splitCount + fixed;
  const surplus = collected - safeTotal;

  let warning: SplitWarning = "none";
  if (people.length === 0) warning = "noParticipants";
  else if (remaining < 0) warning = "overridesExceedTotal";
  else if (splitCount === 0 && remaining > 0) warning = "allOverridden";
  else if (surplus < 0) warning = "shortfall";

  return { perPerson, amounts, fixed, splitCount, collected, surplus, warning };
}

/** "½" shortcut: half of the normal share, rounded up to the step. */
export function halfShare(perPerson: number, step: number) {
  const s = Math.max(1, Math.round(step));
  return Math.ceil(perPerson / 2 / s) * s;
}
