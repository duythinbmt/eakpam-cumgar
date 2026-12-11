/**
 * Money is always an integer number of VND.
 *
 * parseMoney accepts what people type quickly on a phone:
 *   "450"        -> 450.000   (numbers below 1.000 mean thousands)
 *   "450k"       -> 450.000
 *   "1tr2"       -> 1.200.000 ("tr" = triệu; digits after it are the next decimals)
 *   "1,5tr"      -> 1.500.000
 *   "2tr"        -> 2.000.000
 *   "1.200.000"  -> 1.200.000
 *   "1200000"    -> 1.200.000
 *   "97.000đ"    -> 97.000
 * Returns null when the input is not a valid amount.
 */
export function parseMoney(input: string): number | null {
  const raw = input
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "")
    .replace(/(đ|vnd|vnđ|d)$/u, "");
  if (raw === "") return null;

  // 1tr2, 1tr25, 2tr, 1,5tr, 1.5tr, 1 triệu
  const million = /^(\d+)(?:[.,](\d+))?(?:tr|trieu|triệu|m)(\d*)$/u.exec(raw);
  if (million) {
    const [, whole, decimalBefore, decimalAfter] = million;
    if (decimalBefore && decimalAfter) return null;
    const decimals = (decimalBefore ?? decimalAfter ?? "").slice(0, 6).padEnd(6, "0");
    return Number(whole) * 1_000_000 + Number(decimals);
  }

  // 450k, 1,5k, 97.5k
  const thousand = /^(\d+)(?:[.,](\d{1,3}))?(?:k|nghìn|nghin|ng)$/u.exec(raw);
  if (thousand) {
    const [, whole, decimals = ""] = thousand;
    return Number(whole) * 1000 + Number(decimals.padEnd(3, "0"));
  }

  // 1.200.000 or 1,200,000 (thousand separators)
  if (/^\d{1,3}([.,]\d{3})+$/.test(raw)) {
    return Number(raw.replace(/[.,]/g, ""));
  }

  if (/^\d+$/.test(raw)) {
    const n = Number(raw);
    return n > 0 && n < 1000 ? n * 1000 : n;
  }

  return null;
}

const vndFormatter = new Intl.NumberFormat("vi-VN");

/** 97000 -> "97.000đ" (same format in both languages). */
export function formatVnd(amount: number): string {
  return `${vndFormatter.format(Math.round(amount))}đ`;
}
