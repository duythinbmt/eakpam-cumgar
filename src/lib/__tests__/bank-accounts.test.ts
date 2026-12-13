import { describe, expect, it } from "vitest";
import { accountLabel, accountFor, groupByAccount, type TeamBankAccount } from "../bank-accounts";

const a = (id: string, isDefault = false, label: string | null = null): TeamBankAccount => ({
  id,
  label,
  bin: "970436",
  accountNo: `00${id}000000`,
  accountName: "THU QUY",
  isDefault,
});
const accounts = [a("1", true, "Thủ quỹ"), a("2", false, null)];

describe("accountFor", () => {
  it("uses the match's account, else the default, else none", () => {
    expect(accountFor(accounts, "2")?.id).toBe("2");
    expect(accountFor(accounts, null)?.id).toBe("1");
    expect(accountFor(accounts, "deleted")?.id).toBe("1");
    expect(accountFor([a("2")], null)).toBeNull();
  });
});

describe("accountLabel", () => {
  it("prefers the label, then bank code and number", () => {
    expect(accountLabel(accounts[0])).toBe("Thủ quỹ · VCB 001000000");
    expect(accountLabel(accounts[1])).toBe("VCB 002000000");
  });
});

describe("groupByAccount", () => {
  it("adds up unpaid lines per resolved account, default account first", () => {
    const groups = groupByAccount(accounts, [
      { bankAccountId: "2", amount: 50, isPaid: false },
      { bankAccountId: null, amount: 100, isPaid: false },
      { bankAccountId: "1", amount: 20, isPaid: false },
      { bankAccountId: "2", amount: 70, isPaid: true },
      { bankAccountId: "1", amount: 0, isPaid: false },
    ]);
    expect(groups.map((g) => [g.account?.id ?? null, g.amount])).toEqual([
      ["1", 120],
      ["2", 50],
    ]);
  });

  it("keeps money without any usable account in its own group", () => {
    const groups = groupByAccount([], [{ bankAccountId: null, amount: 30, isPaid: false }]);
    expect(groups).toEqual([{ account: null, amount: 30 }]);
  });
});
