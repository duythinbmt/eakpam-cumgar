import { VietQrSheet } from "@/components/billing/vietqr-sheet";
import { accountLabel, groupByAccount, type TeamBankAccount } from "@/lib/bank-accounts";
import { canUseVietQr, transferNote } from "@/lib/vietqr";

/**
 * "Trả hết" (server component): one VietQR button per receiving account, so
 * debts from matches that went to different accounts are paid separately.
 * With one account it is a single button, as before.
 */
export function PayAllButtons({
  accounts,
  lines,
  name,
  title,
  label,
  labelTo,
  size = "default",
}: {
  accounts: TeamBankAccount[];
  lines: { bankAccountId: string | null; amount: number; isPaid: boolean }[];
  name: string;
  title: string;
  /** Button text with a single account, e.g. "Trả hết 240.000đ". */
  label: (amount: number) => string;
  /** Button text per account, e.g. "Trả 240.000đ vào Thủ quỹ · VCB 0123". */
  labelTo: (amount: number, account: string) => string;
  size?: "default" | "lg";
}) {
  const groups = groupByAccount(accounts, lines).filter((g): g is { account: TeamBankAccount; amount: number } => !!g.account && canUseVietQr(g.account));
  if (groups.length === 0) return null;
  return (
    <div className="grid gap-2">
      {groups.map((g) => (
        <VietQrSheet
          key={g.account.id}
          bank={g.account}
          amount={g.amount}
          note={transferNote(`${name} tra het`)}
          title={title}
          label={groups.length === 1 ? label(g.amount) : labelTo(g.amount, accountLabel(g.account))}
          size={size}
          className="w-full"
        />
      ))}
    </div>
  );
}
