import type { NextRequest } from "next/server";
import { matchResult } from "@/lib/match-result";
import { C } from "@/lib/og/colors";
import { notFoundImage, ogContext } from "@/lib/og/context";
import { NUM, OgBean, OgFrame, ogResponse, OgShirt, OgStar } from "@/lib/og/parts";
import { getPublicMatch } from "@/lib/public-data";
import { uuid } from "@/lib/schemas/common";
import { teamKit } from "@/lib/team-kit";
import type { KitPattern } from "@/components/brand/kit-shirt";

/** Share image: match result (1080×1350). ?lang=vi|en */
export async function GET(req: NextRequest, ctx: RouteContext<"/[team]/matches/[id]/og">) {
  const { team: slug, id } = await ctx.params;
  if (!uuid.safeParse(id).success) return notFoundImage();
  const c = await ogContext(slug, req.nextUrl.searchParams.get("lang"));
  if (!c) return notFoundImage();
  const match = await getPublicMatch(c.team.id, id);
  if (!match) return notFoundImage();
  const { t, team } = c;

  const internal = match.type === "internal";
  const home = internal ? (match.side_a_name ?? t("report.sideA")) : team.shortName || team.name;
  const away = internal ? (match.side_b_name ?? t("report.sideB")) : (match.opponent_name ?? "?");
  const result = matchResult(match.type, match.goals_for, match.goals_against);
  const kit = match.kits
    ? { primary: match.kits.primary_color, secondary: match.kits.secondary_color, numberColor: match.kits.number_color, pattern: match.kits.pattern as KitPattern }
    : teamKit(team);

  const people = match.match_participants.map((p) => ({
    id: p.id,
    name: p.players ? p.players.display_name || p.players.full_name : (p.guest_name ?? "?"),
    number: p.jersey_number ?? p.players?.jersey_number ?? null,
    goals: p.goals,
    side: p.side,
  }));
  const scorers = people.filter((p) => p.goals > 0).sort((a, b) => b.goals - a.goals || a.name.localeCompare(b.name));
  const shown = scorers.slice(0, match.opponent_own_goals > 0 ? 5 : 6);
  const mvp = people.find((p) => p.id === match.mvp_participant_id);
  const sideName = (side: string | null) => (side === "A" ? home : side === "B" ? away : null);

  const beans = (n: number) => (
    <div style={{ display: "flex", alignItems: "center", gap: 2 }}>
      {Array.from({ length: Math.min(n, 6) }, (_, i) => (
        <OgBean key={i} size={44} />
      ))}
      {n > 6 && <div style={{ display: "flex", fontFamily: NUM, fontSize: 44, marginLeft: 6 }}>{`×${n}`}</div>}
    </div>
  );

  return ogResponse(
    <OgFrame {...c.frame} label={t("og.fullTime")} spread>
      <div style={{ display: "flex", flexDirection: "column" }}>
      <div style={{ display: "flex", justifyContent: "center", fontSize: 26, fontWeight: 700, letterSpacing: 2, color: C.roast, textTransform: "uppercase" }}>
        {`${c.date(match.played_at)} · ${t(`report.types.${match.type}`)} · ${t("report.fieldN", { n: match.field_type })}`}
      </div>

      {/* Scoreline */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 18 }}>
        <div style={{ display: "flex", width: 300, justifyContent: "center", textAlign: "center", fontSize: home.length > 14 ? 40 : 50, fontWeight: 800, lineHeight: 1.1 }}>{home}</div>
        <div style={{ display: "flex", alignItems: "center", fontFamily: NUM, fontSize: 250, lineHeight: 1 }}>
          <span>{String(match.goals_for)}</span>
          <span style={{ color: C.crema, margin: "0 12px" }}>–</span>
          <span>{String(match.goals_against)}</span>
        </div>
        <div style={{ display: "flex", width: 300, justifyContent: "center", textAlign: "center", fontSize: away.length > 14 ? 40 : 50, fontWeight: 800, lineHeight: 1.1 }}>{away}</div>
      </div>
      {result && (
        <div style={{ display: "flex", justifyContent: "center", marginTop: 4 }}>
          <div
            style={{
              display: "flex",
              padding: "8px 30px",
              borderRadius: 999,
              fontSize: 30,
              fontWeight: 800,
              letterSpacing: 3,
              textTransform: "uppercase",
              background: result === "W" ? C.ray : result === "L" ? C.bazan : C.daquy,
              color: result === "D" ? C.espresso : C.blossom,
            }}
          >
            {t(`report.result.${result}`)}
          </div>
        </div>
      )}

      </div>

      {/* Scorers */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          marginTop: 30,
          padding: "26px 34px",
          borderRadius: 32,
          border: `4px solid ${C.espresso}`,
          background: C.blossom,
          gap: 12,
        }}
      >
        <div style={{ display: "flex", fontSize: 24, fontWeight: 700, letterSpacing: 4, color: C.roast, textTransform: "uppercase" }}>{t("og.scorers")}</div>
        {shown.length === 0 && match.opponent_own_goals === 0 && (
          <div style={{ display: "flex", fontSize: 34, color: C.roast }}>{t("og.noScorers")}</div>
        )}
        {shown.map((p) => (
          <div key={p.id} style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <div style={{ display: "flex", width: 64, fontFamily: NUM, fontSize: 44, color: C.roast }}>{p.number !== null ? String(p.number) : ""}</div>
            <div style={{ display: "flex", flex: 1, fontSize: 38, fontWeight: 700 }}>
              {internal && sideName(p.side) ? `${p.name} · ${sideName(p.side)}` : p.name}
            </div>
            {beans(p.goals)}
          </div>
        ))}
        {scorers.length > shown.length && (
          <div style={{ display: "flex", fontSize: 28, color: C.roast }}>{t("og.more", { count: scorers.length - shown.length })}</div>
        )}
        {match.opponent_own_goals > 0 && (
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <div style={{ display: "flex", width: 64 }} />
            <div style={{ display: "flex", flex: 1, fontSize: 34, fontWeight: 700, color: C.roast }}>{t("og.ownGoals")}</div>
            {beans(match.opponent_own_goals)}
          </div>
        )}
      </div>

      {mvp && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 28,
            marginTop: 26,
            padding: "18px 30px",
            borderRadius: 32,
            background: C.daquy,
            border: `4px solid ${C.espresso}`,
          }}
        >
          <OgShirt kit={kit} width={110} number={mvp.number} id="mvp" />
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 24, fontWeight: 700, letterSpacing: 4, textTransform: "uppercase" }}>
              <OgStar size={28} />
              {t("og.mvp")}
            </div>
            <div style={{ display: "flex", fontSize: 54, fontWeight: 800, lineHeight: 1.1 }}>{mvp.name}</div>
          </div>
        </div>
      )}
    </OgFrame>,
    `ket-qua-${id.slice(0, 8)}`,
  );
}
