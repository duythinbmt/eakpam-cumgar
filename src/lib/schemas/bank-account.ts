import { z } from "zod";
import { BANK_BINS } from "@/lib/banks";
import { text } from "./common";

/** One receiving account (Settings → Tài khoản nhận tiền). */
export const bankAccountSchema = z.object({
  id: z.uuid("invalid").nullable(),
  label: text(40),
  bin: z.enum(BANK_BINS, { error: "required" }),
  accountNo: z.string().trim().regex(/^[0-9]{6,20}$/, "invalidAccount"),
  // VietQR shows the account holder in capitals without diacritics.
  accountName: text(50).transform((v) => v.toUpperCase()),
});

export type BankAccountInput = z.input<typeof bankAccountSchema>;
export type BankAccountValues = z.output<typeof bankAccountSchema>;
