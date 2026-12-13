import type { NextRequest } from "next/server";
import { requireTeamAdmin } from "@/lib/auth";
import { accountFor } from "@/lib/bank-accounts";
import { bankByBin } from "@/lib/banks";
import { buildDuesSheet } from "@/lib/dues-sheet";
import { DuesImage, duesImageHeight } from "@/lib/og/dues-image";
import { notFoundImage, ogContext } from "@/lib/og/context";
import { imageDataUri, ogResponse } from "@/lib/og/parts";
import { getPublicMatch } from "@/lib/public-data";
import { uuid } from "@/lib/schemas/common";
import { canUseVietQr, vietQrUrl } from "@/lib/vietqr";

/**
 * Admin-only "thu tiền" image for one match (?lang=vi|en): bank details and
 * VietQR on top, then everyone's payment status, to post in the group chat.
 * Never cached: it must show the latest payments.
 */
export async function GET(req: NextRequest, ctx: RouteContext<"/admin/[team]/billing/[match]/image">) {
  const { team: slug, match: matchId } = await ctx.params;
  if (!uuid.safeParse(matchId).success) return notFoundImage();
  const auth = await requireTeamAdmin(slug);
  if (!auth.ok) return new Response("Forbidden", { status: 403 });
  const c = await ogContext(slug, req.nextUrl.searchParams.get("lang"));
  if (!c) return notFoundImage();
  const match = await getPublicMatch(c.team.id, matchId);
  if (!match) return notFoundImage();
  const { t, team } = c;

  const sheet = buildDuesSheet(
    match.match_participants.map((p) => ({
      name: p.players ? p.players.display_name || p.players.full_name : (p.guest_name ?? "?"),
      number: p.jersey_number ?? p.players?.jersey_number ?? null,
      amount: p.amount_due,
      isPaid: p.is_paid,
      isGuest: !p.player_id,
    })),
  );

  // The account chosen for this match (or the team default).
  const account = accountFor(team.bankAccounts, match.bank_account_id);
  const bank = account && canUseVietQr(account)
    ? {
        name: bankByBin(account.bin)?.name ?? account.bin,
        accountNo: account.accountNo,
        accountName: account.accountName,
        // vietqr.io's qr_only SVG, rasterised crisp; null if the service is down (the details still show).
        qr: await imageDataUri(vietQrUrl({ bank: account, amount: sheet.perPerson ?? undefined, template: "qr_only" }), 600, 300),
      }
    : null;

  const internal = match.type === "internal";
  const matchTitle = internal
    ? `${match.side_a_name ?? t("report.sideA")} – ${match.side_b_name ?? t("report.sideB")}`
    : `${team.shortName || team.name} – ${match.opponent_name ?? "?"}`;

  return ogResponse(
    <DuesImage
      frame={c.frame}
      sheet={sheet}
      bank={bank}
      text={{
        label: t("duesImage.label"),
        matchTitle,
        matchDate: c.date(match.played_at),
        transfer: t("duesImage.transfer"),
        perPerson: t("duesImage.perPerson"),
        note: t("duesImage.note"),
        noteValue: t("duesImage.noteValue", { date: c.date(match.played_at, "ddMM") }),
        noBank: t("duesImage.noBank"),
        progress: t("duesImage.progress", { paid: sheet.paidCount, total: sheet.payers }),
        remaining: t("duesImage.remaining"),
        allPaid: t("duesImage.allPaid"),
        updated: t("duesImage.updated", { time: c.date(new Date().toISOString(), "HH:mm · dd/MM") }),
        guest: t("og.guest"),
        status: { paid: t("duesImage.paid"), unpaid: t("duesImage.unpaid"), exempt: t("duesImage.exempt") },
      }}
    />,
    "thu-tien",
    // 2× (2160 px wide): stays sharp after Zalo/Messenger recompress it.
    { height: duesImageHeight(sheet.rows.length), scale: 2, cacheControl: "private, no-store" },
  );
}
