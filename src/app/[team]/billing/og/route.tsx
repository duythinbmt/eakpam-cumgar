import type { NextRequest } from "next/server";
import { ElephantMark } from "@/lib/og/elephant-mark";
import { formatVnd } from "@/lib/money";
import { C } from "@/lib/og/colors";
import { notFoundImage, ogContext } from "@/lib/og/context";
import { NUM, OgFrame, ogResponse } from "@/lib/og/parts";
import { getBilling, getTeamToday } from "@/lib/public-data";

const SHOWN = 8;

/** Share image: team dues (total outstanding + who still owes). ?lang=vi|en */
export async function GET(req: NextRequest, ctx: RouteContext<"/[team]/billing/og">) {
  const { team: slug } = await ctx.params;
  const c = await ogContext(slug, req.nextUrl.searchParams.get("lang"));
  if (!c) return notFoundImage();
  const [{ people, totals }, today] = await Promise.all([getBilling(c.team.id), getTeamToday()]);
  const { t } = c;
  const debtors = people.filter((p) => p.outstanding > 0).sort((a, b) => b.outstanding - a.outstanding);
  const shown = debtors.slice(0, debtors.length > SHOWN ? SHOWN - 1 : SHOWN);

  return ogResponse(
    <OgFrame {...c.frame} label={t("og.dues")}>
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between" }}>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 26, fontWeight: 700, letterSpacing: 4, color: C.roast, textTransform: "uppercase" }}>{t("og.outstanding")}</div>
          <div style={{ display: "flex", fontFamily: NUM, fontSize: 150, lineHeight: 1, color: debtors.length ? C.bazan : C.ray }}>{formatVnd(totals.outstanding)}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", fontSize: 28, fontWeight: 700, color: C.roast }}>
          <div style={{ display: "flex" }}>{t("og.people", { count: debtors.length })}</div>
          <div style={{ display: "flex", fontSize: 24, fontWeight: 400 }}>{t("og.asOf", { date: `${today.slice(8, 10)}/${today.slice(5, 7)}/${today.slice(0, 4)}` })}</div>
        </div>
      </div>

      {debtors.length === 0 ? (
        <div style={{ display: "flex", flex: 1, flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 30 }}>
          <ElephantMark size={320} />
          <div style={{ display: "flex", fontSize: 48, fontWeight: 800, textAlign: "center" }}>{t("og.allSettled")}</div>
        </div>
      ) : (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            marginTop: 30,
            padding: "20px 36px",
            borderRadius: 32,
            border: `4px solid ${C.espresso}`,
            background: C.blossom,
          }}
        >
          <div style={{ display: "flex", fontSize: 24, fontWeight: 700, letterSpacing: 4, color: C.roast, textTransform: "uppercase", padding: "8px 0" }}>{t("og.owes")}</div>
          {shown.map((p, i) => (
            <div key={p.key} style={{ display: "flex", alignItems: "center", gap: 18, padding: "8px 0", borderTop: i === 0 ? "none" : `2px dashed ${C.crema}` }}>
              <div style={{ display: "flex", width: 64, fontFamily: NUM, fontSize: 42, color: C.roast }}>{p.number !== null ? String(p.number) : ""}</div>
              <div style={{ display: "flex", flex: 1, fontSize: 34, fontWeight: 700 }}>{p.isGuest ? `${p.name} (${t("og.guest")})` : p.name}</div>
              <div style={{ display: "flex", fontFamily: NUM, fontSize: 48, color: C.bazan }}>{formatVnd(p.outstanding)}</div>
            </div>
          ))}
          {debtors.length > shown.length && (
            <div style={{ display: "flex", padding: "12px 0", borderTop: `2px dashed ${C.crema}`, fontSize: 30, color: C.roast }}>
              {t("og.more", { count: debtors.length - shown.length })}
            </div>
          )}
        </div>
      )}
      <div style={{ display: "flex", justifyContent: "center", marginTop: "auto", paddingTop: 20, fontSize: 26, fontWeight: 700, color: C.roast }}>{t("og.scanHint")}</div>
    </OgFrame>,
    "cong-no",
  );
}
