import type { NextRequest } from "next/server";
import { FORMATIONS } from "@/lib/formations";
import { getPublicLineup } from "@/lib/lineup-data";
import { C } from "@/lib/og/colors";
import { notFoundImage, ogContext } from "@/lib/og/context";
import { NUM, OgFrame, ogResponse, OgShirt } from "@/lib/og/parts";
import { uuid } from "@/lib/schemas/common";
import { teamKit } from "@/lib/team-kit";

const ROWS = 12;

/** Share image: line-up on the pitch (1080×1350). ?lang=vi|en */
export async function GET(req: NextRequest, ctx: RouteContext<"/[team]/tactics/[id]/og">) {
  const { team: slug, id } = await ctx.params;
  if (!uuid.safeParse(id).success) return notFoundImage();
  const c = await ogContext(slug, req.nextUrl.searchParams.get("lang"));
  if (!c) return notFoundImage();
  const lineup = await getPublicLineup(c.team.id, id);
  if (!lineup) return notFoundImage();
  const { t } = c;

  const kit = lineup.kit ?? teamKit(c.team);
  const height = lineup.bench.length > 0 ? 790 : 840;
  const PITCH = { width: Math.round(height * 0.77), height };
  const shirt = lineup.fieldType === 11 ? 78 : lineup.fieldType === 7 ? 96 : 108;
  const line = "rgba(255,253,247,0.6)";
  // Pitch markings in a 75×100 box (same geometry as the web pitch).
  const sx = PITCH.width / 75;
  const sy = PITCH.height / 100;
  const box = (x: number, y: number, w: number, h: number) => ({
    position: "absolute" as const,
    left: x * sx,
    top: y * sy,
    width: w * sx,
    height: h * sy,
    border: `3px solid ${line}`,
    display: "flex",
  });
  const benchNames = lineup.bench.map((b) => b.name ?? (b.number !== null ? `#${b.number}` : "?"));

  return ogResponse(
    <OgFrame {...c.frame} label={t("og.lineup")}>
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 24 }}>
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          <div style={{ display: "flex", fontSize: 46, fontWeight: 800, lineHeight: 1.1 }}>{lineup.name}</div>
          {lineup.match && (
            <div style={{ display: "flex", fontSize: 26, fontWeight: 700, color: C.roast }}>
              {`${lineup.match.label} · ${c.date(lineup.match.playedAt, "dd/MM/yyyy")}`}
            </div>
          )}
        </div>
        <div style={{ display: "flex", fontFamily: NUM, fontSize: 64, color: C.bazan }}>{lineup.formation}</div>
      </div>

      <div style={{ display: "flex", justifyContent: "center", marginTop: 22 }}>
        <div
          style={{
            display: "flex",
            position: "relative",
            width: PITCH.width,
            height: PITCH.height,
            background: C.ray,
            borderRadius: 24,
            border: `6px solid ${C.espresso}`,
            overflow: "hidden",
          }}
        >
          {/* coffee-farm grass rows */}
          {Array.from({ length: ROWS / 2 }, (_, i) => (
            <div
              key={i}
              style={{ position: "absolute", left: 0, top: (i * 2 * PITCH.height) / ROWS, width: PITCH.width, height: PITCH.height / ROWS, background: "rgba(255,255,255,0.07)", display: "flex" }}
            />
          ))}
          <div style={box(3, 3, 69, 94)} />
          <div style={{ ...box(3, 50, 69, 0), borderWidth: "3px 0 0 0" }} />
          <div
            style={{ position: "absolute", left: 28.5 * sx, top: 50 * sy - 9 * sx, width: 18 * sx, height: 18 * sx, borderRadius: 999, border: `3px solid ${line}`, display: "flex" }}
          />
          <div style={box(17.5, 3, 40, 15)} />
          <div style={box(28.5, 3, 18, 6)} />
          <div style={box(17.5, 82, 40, 15)} />
          <div style={box(28.5, 91, 18, 6)} />

          {FORMATIONS[lineup.formation].slots.map((s) => {
            const spot = lineup.slots[s.key];
            const left = (s.x / 100) * PITCH.width - shirt / 2 - 20;
            // Squeeze y into the pitch so the keeper's name stays inside.
            const top = ((3 + s.y * 0.85) / 100) * PITCH.height - shirt * 0.55;
            return (
              <div key={s.key} style={{ position: "absolute", left, top, width: shirt + 40, display: "flex", flexDirection: "column", alignItems: "center" }}>
                {spot ? (
                  <OgShirt kit={kit} width={shirt} number={spot.number} id={s.key} />
                ) : (
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      width: shirt * 0.8,
                      height: shirt * 0.8,
                      borderRadius: 999,
                      border: `3px dashed ${C.cream}`,
                      color: C.cream,
                      fontFamily: NUM,
                      fontSize: shirt * 0.26,
                    }}
                  >
                    {s.key}
                  </div>
                )}
                {spot?.name && (
                  <div
                    style={{
                      display: "flex",
                      marginTop: -4,
                      padding: "2px 10px",
                      borderRadius: 10,
                      background: "rgba(36,22,15,0.88)",
                      color: C.cream,
                      fontSize: lineup.fieldType === 11 ? 20 : 24,
                      fontWeight: 700,
                      maxWidth: shirt + 40,
                    }}
                  >
                    {spot.name.trim().split(/\s+/).pop()!}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {benchNames.length > 0 && (
        <div style={{ display: "flex", marginTop: 20, fontSize: 26, color: C.roast }}>
          <span style={{ fontWeight: 800, color: C.espresso, marginRight: 10 }}>{`${t("og.bench")}:`}</span>
          <span>{benchNames.slice(0, 8).join(", ") + (benchNames.length > 8 ? "…" : "")}</span>
        </div>
      )}
    </OgFrame>,
    `doi-hinh-${id.slice(0, 8)}`,
  );
}
