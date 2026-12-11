import { describe, expect, it } from "vitest";
import { canUseVietQr, dayMonthInZone, sanitizeNote, stripAccents, transferNote, vietQrUrl } from "@/lib/vietqr";

describe("vietqr", () => {
  it("strips Vietnamese accents including đ", () => {
    expect(stripAccents("Nguyễn Văn Ưng · Đắk Lắk")).toBe("Nguyen Van Ung · Dak Lak");
  });

  it("sanitizes notes: no special characters, single spaces, max 50", () => {
    expect(sanitizeNote("H'Hen  Niê / tiền sân!")).toBe("H Hen Nie tien san");
    expect(sanitizeNote("a".repeat(80))).toHaveLength(50);
  });

  it("builds the transfer note '<Tên> <ddMM>'", () => {
    expect(transferNote("Ưng", { day: 7, month: 12 })).toBe("Ung 0712");
    expect(transferNote("Y Bhin Êban")).toBe("Y Bhin Eban");
    const long = transferNote("Nguyễn Văn Một Cái Tên Rất Rất Rất Dài Không Tưởng Nổi", { day: 1, month: 1 });
    expect(long.length).toBeLessThanOrEqual(50);
    expect(long.endsWith(" 0101")).toBe(true);
  });

  it("reads the day/month in Asia/Ho_Chi_Minh", () => {
    // 2026-12-07 18:30 UTC is already 8 December in Vietnam.
    expect(dayMonthInZone("2026-12-07T18:30:00Z")).toEqual({ day: 8, month: 12 });
  });

  it("builds the img.vietqr.io quick link", () => {
    const url = new URL(
      vietQrUrl({
        bank: { bin: "970436", accountNo: "0123456789", accountName: "Nguyễn Văn A" },
        amount: 97000,
        note: "Ưng 0712",
      }),
    );
    expect(url.origin + url.pathname).toBe("https://img.vietqr.io/image/970436-0123456789-compact2.svg");
    expect(url.searchParams.get("amount")).toBe("97000");
    expect(url.searchParams.get("addInfo")).toBe("Ung 0712");
    expect(url.searchParams.get("accountName")).toBe("NGUYEN VAN A");
  });

  it("omits zero amounts and empty notes", () => {
    const url = new URL(vietQrUrl({ bank: { bin: "970436", accountNo: "123456" } }));
    expect(url.search).toBe("");
  });

  it("validates bank accounts before building a QR", () => {
    expect(canUseVietQr({ bin: "970436", accountNo: "0123456789" })).toBe(true);
    expect(canUseVietQr({ bin: "", accountNo: "0123" })).toBe(false);
    expect(canUseVietQr({ bin: "970436", accountNo: "01234567890123456789" })).toBe(false);
    expect(canUseVietQr(null)).toBe(false);
  });
});
