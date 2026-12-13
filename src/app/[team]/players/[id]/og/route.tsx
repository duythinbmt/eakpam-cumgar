import type { NextRequest } from "next/server";
import { C } from "@/lib/og/colors";
import { notFoundImage, ogContext } from "@/lib/og/context";
import { imageDataUri, NUM, OgFrame, ogResponse, OgShirt, OgThoCam } from "@/lib/og/parts";
import { DEFAULT_ORIGIN } from "@/lib/player-origin";
import { getProfileStats, getPublicPlayer, getReferenceYear } from "@/lib/public-data";
import { uuid } from "@/lib/schemas/common";
import { teamKit } from "@/lib/team-kit";

/** Share image: the player's OriginCard (coffee-bag label), all-time numbers. ?lang=vi|en */
export async function GET(req: NextRequest, ctx: RouteContext<"/[team]/players/[id]/og">) {
  const { team: slug, id } = await ctx.params;
  if (!uuid.safeParse(id).success) return notFoundImage();
  const c = await ogContext(slug, req.nextUrl.searchParams.get("lang"));
  if (!c) return notFoundImage();
  const [player, stats, year] = await Promise.all([getPublicPlayer(c.team.id, id), getProfileStats(c.team.id, id, {}), getReferenceYear()]);
  if (!player) return notFoundImage();
  const { t } = c;
  const avatar = await imageDataUri(player.avatarUrl, 480);

  const name = player.display_name || player.full_name;
  const rows: [string, string][] = [[t("origin.origin"), player.origin || DEFAULT_ORIGIN]];
  if (player.birth_year) rows.push([t("origin.vintage"), `${player.birth_year} (${t("origin.age", { age: year - player.birth_year })})`]);
  if (player.position || player.preferred_foot) {
    rows.push([
      t("origin.position"),
      [player.position && t(`positions.${player.position}`), player.preferred_foot && t(`foot.${player.preferred_foot}`)].filter(Boolean).join(" · "),
    ]);
  }
  const perMatch = stats.matches_played > 0 ? stats.goals / stats.matches_played : 0;
  const tiles: [string, string, boolean][] = [
    [t("profile.tiles.matches"), String(stats.matches_played), false],
    [t("profile.tiles.goals"), String(stats.goals), true],
    [t("profile.tiles.perMatch"), perMatch.toFixed(2).replace(".", c.locale === "vi" ? "," : "."), false],
    [t("profile.tiles.attendance"), `${stats.attendance_pct}%`, false],
  ];

  return ogResponse(
    <OgFrame {...c.frame} label={t("og.player")} spread>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          borderRadius: 28,
          border: `5px solid ${C.espresso}`,
          background: C.blossom,
          boxShadow: `12px 12px 0 0 ${C.espresso}`,
          overflow: "hidden",
        }}
      >
        <OgThoCam width={958} height={24} />
        <div style={{ display: "flex", flexDirection: "column", padding: "34px 44px 40px", gap: 26 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 24 }}>
            <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
              <div style={{ display: "flex", alignItems: "baseline", gap: 18 }}>
                <span style={{ fontSize: 30, fontWeight: 700, letterSpacing: 6, color: C.roast, textTransform: "uppercase" }}>{t("origin.lot")}</span>
                <span style={{ fontFamily: NUM, fontSize: 150, lineHeight: 1, color: C.bazan }}>{`#${player.jersey_number ?? "–"}`}</span>
              </div>
              <div style={{ display: "flex", fontSize: name.length > 16 ? 62 : 80, fontWeight: 800, lineHeight: 1.05, textTransform: "uppercase", letterSpacing: -1 }}>{name}</div>
              {player.display_name && player.display_name !== player.full_name && (
                <div style={{ display: "flex", fontSize: 30, color: C.roast, marginTop: 6 }}>{player.full_name}</div>
              )}
            </div>
            {avatar ? (
              // eslint-disable-next-line @next/next/no-img-element -- next/og renders plain <img>
              <img
                src={avatar}
                width={260}
                height={260}
                alt=""
                style={{ objectFit: "cover", borderRadius: 20, border: `5px solid ${C.espresso}`, transform: "rotate(-3deg)" }}
              />
            ) : (
              <div style={{ display: "flex", transform: "rotate(-4deg)" }}>
                <OgShirt kit={teamKit(c.team)} width={260} number={player.jersey_number} name={name} id="card" />
              </div>
            )}
          </div>

          <div style={{ display: "flex", flexDirection: "column" }}>
            {rows.map(([label, value]) => (
              <div key={label} style={{ display: "flex", alignItems: "center", padding: "14px 0", borderTop: `2px dashed ${C.crema}` }}>
                <div style={{ display: "flex", width: 230, fontSize: 24, fontWeight: 700, letterSpacing: 4, color: C.roast, textTransform: "uppercase" }}>{label}</div>
                <div style={{ display: "flex", flex: 1, fontSize: 34, fontWeight: 700 }}>{value}</div>
              </div>
            ))}
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 18, color: C.roast }}>
            <div style={{ display: "flex", flex: 1, height: 2, background: C.crema }} />
            <div style={{ display: "flex", fontSize: 24, fontWeight: 700, letterSpacing: 6, textTransform: "uppercase" }}>{t("origin.flavor")}</div>
            <div style={{ display: "flex", flex: 1, height: 2, background: C.crema }} />
          </div>
          <div style={{ display: "flex", gap: 16 }}>
            {tiles.map(([label, value, accent]) => (
              <div
                key={label}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  flex: 1,
                  padding: "16px 20px",
                  borderRadius: 20,
                  border: `3px solid ${accent ? C.espresso : C.crema}`,
                  background: accent ? C.daquy : C.cream,
                }}
              >
                <div style={{ display: "flex", fontSize: 19, fontWeight: 700, letterSpacing: 1, textTransform: "uppercase", color: accent ? C.espresso : C.roast }}>{label}</div>
                <div style={{ display: "flex", fontFamily: NUM, fontSize: 88, lineHeight: 1 }}>{value}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </OgFrame>,
    `cau-thu-${id.slice(0, 8)}`,
  );
}
