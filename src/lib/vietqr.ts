/**
 * VietQR quick link (img.vietqr.io), per vietqr.io "Link tạo mã nhanh":
 *   https://img.vietqr.io/image/<BANK_ID>-<ACCOUNT_NO>-<TEMPLATE>.svg?amount=&addInfo=&accountName=
 * - BANK_ID: NAPAS BIN (e.g. 970436) is accepted.
 * - ACCOUNT_NO: letters/digits, max 19 characters.
 * - addInfo: max 50 characters, no special characters (we also strip accents).
 * - SVG is the recommended format (PNG/JPEG are being phased out).
 * - Rate limit: 10 QR / 10 s per IP, so images are only requested when a QR is opened.
 */

export const VIETQR_NOTE_MAX = 50;

/** "Nguyễn Văn Ưng" -> "Nguyen Van Ung" */
export function stripAccents(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D");
}

/** Keep only letters, digits and single spaces; cut to VietQR's limit. */
export function sanitizeNote(text: string, max = VIETQR_NOTE_MAX): string {
  return stripAccents(text)
    .replace(/[^A-Za-z0-9 ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max)
    .trim();
}

/**
 * Transfer note "<Tên> <dd/MM>". The slash is a special character for
 * VietQR, so the date is written "ddMM" with a space: "Ung 0712".
 */
export function transferNote(name: string, date?: { day: number; month: number } | null): string {
  const dd = date ? ` ${String(date.day).padStart(2, "0")}${String(date.month).padStart(2, "0")}` : "";
  const base = sanitizeNote(name, VIETQR_NOTE_MAX - dd.length);
  return `${base}${dd}`.trim();
}

/** Day and month of a timestamp in the team's time zone. */
export function dayMonthInZone(iso: string, timeZone = "Asia/Ho_Chi_Minh") {
  const parts = new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "2-digit", timeZone }).formatToParts(new Date(iso));
  return {
    day: Number(parts.find((p) => p.type === "day")?.value),
    month: Number(parts.find((p) => p.type === "month")?.value),
  };
}

export type BankAccount = { bin: string; accountNo: string; accountName?: string | null };

export function canUseVietQr(bank: Partial<BankAccount> | null | undefined): bank is BankAccount {
  return !!bank?.bin && /^\d{6}$/.test(bank.bin) && !!bank.accountNo && /^[A-Za-z0-9]{1,19}$/.test(bank.accountNo);
}

export function vietQrUrl({
  bank,
  amount,
  note,
  template = "compact2",
}: {
  bank: BankAccount;
  amount?: number;
  note?: string;
  template?: "compact2" | "compact" | "qr_only" | "print";
}): string {
  const url = new URL(`https://img.vietqr.io/image/${bank.bin}-${bank.accountNo}-${template}.svg`);
  if (amount && amount > 0) url.searchParams.set("amount", String(Math.round(amount)));
  const cleanNote = note ? sanitizeNote(note) : "";
  if (cleanNote) url.searchParams.set("addInfo", cleanNote);
  if (bank.accountName) url.searchParams.set("accountName", stripAccents(bank.accountName).toUpperCase());
  return url.toString();
}
