import { bankByBin } from "@/lib/banks";

/** One of the team's receiving accounts (public: shown with VietQR). */
export type TeamBankAccount = {
  id: string;
  label: string | null;
  bin: string;
  accountNo: string;
  accountName: string | null;
  isDefault: boolean;
};

/** The account a match's money goes to: its own, else the team default, else none. */
export function accountFor(accounts: TeamBankAccount[], bankAccountId: string | null | undefined): TeamBankAccount | null {
  return accounts.find((a) => a.id === bankAccountId) ?? accounts.find((a) => a.isDefault) ?? null;
}

/** "Thủ quỹ · VCB 0123456789", or "VCB 0123456789" without a label. */
export function accountLabel(account: TeamBankAccount): string {
  const bank = `${bankByBin(account.bin)?.code ?? account.bin} ${account.accountNo}`;
  return account.label ? `${account.label} · ${bank}` : bank;
}

/**
 * Unpaid money per receiving account ("Trả hết" per account when matches
 * went to different accounts). The default account comes first.
 */
export function groupByAccount(
  accounts: TeamBankAccount[],
  lines: { bankAccountId: string | null; amount: number; isPaid: boolean }[],
): { account: TeamBankAccount | null; amount: number }[] {
  const groups = new Map<string | null, { account: TeamBankAccount | null; amount: number }>();
  for (const l of lines) {
    if (l.isPaid || l.amount <= 0) continue;
    const account = accountFor(accounts, l.bankAccountId);
    const key = account?.id ?? null;
    const group = groups.get(key) ?? { account, amount: 0 };
    group.amount += l.amount;
    groups.set(key, group);
  }
  return [...groups.values()].sort((x, y) => Number(!!y.account?.isDefault) - Number(!!x.account?.isDefault));
}
