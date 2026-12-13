/**
 * One match's payment sheet (the "thu tiền" image admins post in the group
 * chat): who still owes first, then who has paid, then who plays for free.
 */

export type DuesSheetInput = { name: string; amount: number; isPaid: boolean; number: number | null; isGuest: boolean };
export type DuesStatus = "unpaid" | "paid" | "exempt";
export type DuesRow = DuesSheetInput & { status: DuesStatus };

const ORDER: Record<DuesStatus, number> = { unpaid: 0, paid: 1, exempt: 2 };

export function buildDuesSheet(people: DuesSheetInput[]) {
  const rows: DuesRow[] = people
    .map((p) => ({ ...p, status: (p.amount <= 0 ? "exempt" : p.isPaid ? "paid" : "unpaid") as DuesStatus }))
    .sort((a, b) => ORDER[a.status] - ORDER[b.status] || a.name.localeCompare(b.name, "vi"));

  const payers = rows.filter((r) => r.status !== "exempt");
  const paid = payers.filter((r) => r.status === "paid");
  const total = payers.reduce((s, r) => s + r.amount, 0);
  const collected = paid.reduce((s, r) => s + r.amount, 0);
  const amounts = new Set(payers.map((r) => r.amount));

  return {
    rows,
    payers: payers.length,
    paidCount: paid.length,
    total,
    collected,
    outstanding: total - collected,
    /** The share everyone pays, when it is the same for all payers (shown in the QR). */
    perPerson: amounts.size === 1 ? [...amounts][0] : null,
  };
}

export type DuesSheet = ReturnType<typeof buildDuesSheet>;
