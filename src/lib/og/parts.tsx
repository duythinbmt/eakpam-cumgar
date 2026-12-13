import "server-only";
import { cacheLife } from "next/cache";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import type { KitColors } from "@/lib/lineup-view";
import { C } from "./colors";
import { OG_FONTS } from "./fonts";

/**
 * Building blocks for share images (next/og, Satori). Satori only knows
 * flexbox and inline styles: every element with several children needs
 * display: flex. SVGs carry no text (they are rasterised without fonts):
 * numbers and names are laid over them as text.
 */

export const OG_SIZE = { width: 1080, height: 1350 };
export const SANS = "Be Vietnam Pro";
export const NUM = "Barlow Condensed";

export type OgLocale = "vi" | "en";
export const ogLocale = (value: string | null): OgLocale => (value === "en" ? "en" : "vi");

export function ogResponse(
  element: React.ReactElement,
  filename: string,
  {
    height = OG_SIZE.height,
    scale = 1,
    cacheControl = "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400",
  }: {
    height?: number;
    /** Render the 1080-wide layout this many times larger (sharper text in chat apps). */
    scale?: number;
    cacheControl?: string;
  } = {},
) {
  const width = OG_SIZE.width;
  const body =
    scale === 1 ? (
      element
    ) : (
      <div style={{ display: "flex", width: width * scale, height: height * scale }}>
        <div style={{ display: "flex", width, height, flexShrink: 0, transform: `scale(${scale})`, transformOrigin: "top left" }}>{element}</div>
      </div>
    );
  return new ImageResponse(body, {
    width: width * scale,
    height: height * scale,
    fonts: OG_FONTS,
    headers: {
      "Cache-Control": cacheControl,
      "Content-Disposition": `inline; filename="${filename}.png"`,
    },
  });
}

/**
 * A remote image as a PNG data URI (or null), so one bad photo never breaks a
 * card. Satori detects WebP but cannot draw it, and uploads are WebP, so
 * everything is converted with sharp (and shrunk to at most `max` px).
 */
export async function imageDataUri(url: string | null, max = 512, density?: number): Promise<string | null> {
  "use cache";
  cacheLife("hours");
  if (!url) return null;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
    if (!res.ok || !(res.headers.get("content-type") ?? "").startsWith("image/")) return null;
    // density: render SVGs (e.g. a VietQR code) sharp instead of at 72 dpi.
    const png = await sharp(Buffer.from(await res.arrayBuffer()), density ? { density } : {})
      .resize(max, max, { fit: "inside", withoutEnlargement: true })
      .png()
      .toBuffer();
    return `data:image/png;base64,${png.toString("base64")}`;
  } catch {
    return null;
  }
}

/** Five-point star (the fonts have no ★ glyph). */
export function OgStar({ size, color = C.espresso }: { size: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24">
      <polygon points="12,2 14.9,8.6 22,9.3 16.6,14 18.2,21 12,17.3 5.8,21 7.4,14 2,9.3 9.1,8.6" fill={color} />
    </svg>
  );
}

const SHIRT = "M30 9 L42 4 Q50 13 58 4 L70 9 L95 23 L85 42 L74 36 L74 106 L26 106 L26 36 L15 42 L5 23 Z";

/** KitShirt for share images: shirt as SVG, number and short name as text on top. */
export function OgShirt({
  kit,
  width,
  number,
  name,
  id,
}: {
  kit: KitColors;
  width: number;
  number?: number | null;
  name?: string | null;
  id: string;
}) {
  const height = width * 1.1;
  const clip = `og-shirt-${id}`;
  const short = name ? name.trim().split(/\s+/).pop()!.toUpperCase() : null;
  const outline = { textShadow: `0 0 ${Math.max(2, width / 40)}px ${C.espresso}, 0 ${width / 60}px 0 ${C.espresso}` };
  return (
    <div style={{ display: "flex", position: "relative", width, height }}>
      <svg width={width} height={height} viewBox="0 0 100 110">
        <defs>
          <clipPath id={clip}>
            <path d={SHIRT} />
          </clipPath>
        </defs>
        <g clipPath={`url(#${clip})`}>
          <rect width="100" height="110" fill={kit.primary} />
          {kit.pattern === "stripes" && [18, 34, 50, 66, 82].map((x) => <rect key={x} x={x - 4} y="0" width="8" height="110" fill={kit.secondary} />)}
          {kit.pattern === "hoops" && [30, 52, 74, 96].map((y) => <rect key={y} x="0" y={y} width="100" height="10" fill={kit.secondary} />)}
          {kit.pattern === "halves" && <rect x="50" y="0" width="50" height="110" fill={kit.secondary} />}
          {kit.pattern === "sash" && <polygon points="22,0 40,0 100,82 100,104" fill={kit.secondary} />}
          <rect x="26" y="36" width="10" height="70" fill="#000" opacity="0.06" />
          <rect x="64" y="36" width="10" height="70" fill="#000" opacity="0.06" />
          <path d="M15 42 L5 23 L8 21 L18 40 Z M85 42 L95 23 L92 21 L82 40 Z" fill={kit.secondary} opacity="0.9" />
        </g>
        <path d={SHIRT} fill="none" stroke={C.espresso} strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M42 4 Q50 15 58 4" fill="none" stroke={C.espresso} strokeWidth="2.5" strokeLinecap="round" />
      </svg>
      {short && (
        <div
          style={{
            position: "absolute",
            top: height * 0.31,
            left: 0,
            width,
            display: "flex",
            justifyContent: "center",
            fontFamily: NUM,
            fontSize: width * (short.length > 8 ? 0.075 : 0.095),
            letterSpacing: 1,
            color: kit.numberColor,
            ...outline,
          }}
        >
          {short}
        </div>
      )}
      {number !== null && number !== undefined && (
        <div
          style={{
            position: "absolute",
            top: height * (short ? 0.44 : 0.38),
            left: 0,
            width,
            display: "flex",
            justifyContent: "center",
            fontFamily: NUM,
            fontSize: width * 0.4,
            lineHeight: 1,
            color: kit.numberColor,
            ...outline,
          }}
        >
          {String(number)}
        </div>
      )}
    </div>
  );
}

/** One roasted coffee bean (goal marker). */
export function OgBean({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24">
      <g transform="rotate(32 12 12)">
        <ellipse cx="12" cy="12" rx="7" ry="10" fill={C.roast} />
        <ellipse cx="10" cy="9" rx="2.2" ry="4" fill={C.blossom} opacity="0.18" />
        <path d="M12 2.5c-3 5 3 13 0 19" fill="none" stroke={C.espresso} strokeWidth="1.8" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/** Brocade band (same motif as ThoCamBand), repeated across the width. */
export function OgThoCam({ width = OG_SIZE.width, height = 28, ink = C.espresso }: { width?: number; height?: number; ink?: string }) {
  const unit = 48;
  const count = Math.ceil(width / ((unit * height) / 16)) + 1;
  return (
    <svg width={width} height={height} viewBox={`0 0 ${(width * 16) / height} 16`} preserveAspectRatio="none">
      {Array.from({ length: count }, (_, i) => (
        <g key={i} transform={`translate(${i * unit} 0)`}>
          <rect y="0" width="48" height="1.5" fill={ink} />
          <rect y="14.5" width="48" height="1.5" fill={ink} />
          <polygon fill={C.bazan} points="0,1.5 4,5 8,1.5 12,5 16,1.5 20,5 24,1.5 28,5 32,1.5 36,5 40,1.5 44,5 48,1.5" />
          <polygon fill={C.bazan} points="0,14.5 4,11 8,14.5 12,11 16,14.5 20,11 24,14.5 28,11 32,14.5 36,11 40,14.5 44,11 48,14.5" />
          <polygon fill={C.daquy} points="24,3.5 29,8 24,12.5 19,8" />
          <polygon fill={ink} points="24,6 26,8 24,10 22,8" />
          <path fill={C.ray} d="M7 7h2V6h2v1h2v2h-2v1H9V9H7z" />
          <path fill={C.ray} d="M35 7h2V6h2v1h2v2h-2v1h-2V9h-2z" />
        </g>
      ))}
    </svg>
  );
}

/** Team logo, or a shield with initials in the team colours. */
export function OgCrest({ logo, name, primary, secondary, size }: { logo: string | null; name: string; primary: string; secondary: string; size: number }) {
  if (logo) {
    // eslint-disable-next-line @next/next/no-img-element -- next/og renders plain <img>
    return <img src={logo} width={size} height={size} alt="" style={{ objectFit: "contain" }} />;
  }
  const initials = name
    .replace(/^FC\s+/i, "")
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  return (
    <div style={{ display: "flex", position: "relative", width: size, height: size * (56 / 48) }}>
      <svg width={size} height={size * (56 / 48)} viewBox="0 0 48 56">
        <path d="M24 2 L45 9 V28 C45 42 35 50 24 54 C13 50 3 42 3 28 V9 Z" fill={primary} stroke={C.espresso} strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M3 22 H45" stroke={secondary} strokeWidth="3" />
        <path d="M8 22 l4 -4 l4 4 l4 -4 l4 4 l4 -4 l4 4 l4 -4 l4 4" fill="none" stroke={C.daquy} strokeWidth="1.8" />
      </svg>
      <div
        style={{
          position: "absolute",
          top: size * 0.55,
          left: 0,
          width: size,
          display: "flex",
          justifyContent: "center",
          fontFamily: NUM,
          fontSize: size * 0.36,
          lineHeight: 1,
          color: secondary,
        }}
      >
        {initials}
      </div>
    </div>
  );
}

export type OgTeam = { name: string; logo: string | null; primary: string; secondary: string };

/**
 * Matchday-programme frame: espresso header with crest, team name and the
 * card's label; brocade bands; footer with the roastery line and site.
 */
export function OgFrame({
  team,
  label,
  tagline,
  footer,
  site,
  spread = false,
  children,
}: {
  /** Spread the body's blocks over the height instead of stacking them at the top. */
  spread?: boolean;
  team: OgTeam;
  label: string;
  tagline: string;
  footer: string;
  site: string;
  children: React.ReactNode;
}) {
  return (
    <div style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%", background: C.cream, color: C.espresso, fontFamily: SANS }}>
      <div style={{ display: "flex", alignItems: "center", gap: 28, padding: "44px 56px 36px", background: C.espresso, color: C.cream }}>
        <OgCrest logo={team.logo} name={team.name} primary={team.primary} secondary={team.secondary} size={112} />
        <div style={{ display: "flex", flexDirection: "column", flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", fontSize: 20, fontWeight: 700, letterSpacing: 2, color: C.crema, textTransform: "uppercase", whiteSpace: "nowrap" }}>{tagline}</div>
          <div style={{ display: "flex", fontSize: 52, fontWeight: 800, lineHeight: 1.1, letterSpacing: -1 }}>{team.name}</div>
        </div>
        <div
          style={{
            display: "flex",
            padding: "10px 22px",
            borderRadius: 999,
            background: C.daquy,
            color: C.espresso,
            fontSize: 24,
            fontWeight: 800,
            letterSpacing: 2,
            whiteSpace: "nowrap",
          }}
        >
          {label}
        </div>
      </div>
      <OgThoCam />
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          flex: 1,
          padding: "40px 56px",
          minHeight: 0,
          justifyContent: spread ? "space-between" : "flex-start",
        }}
      >
        {children}
      </div>
      <OgThoCam />
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "22px 56px 30px",
          background: C.espresso,
          color: C.crema,
          fontSize: 24,
          fontWeight: 700,
        }}
      >
        <div style={{ display: "flex" }}>{footer}</div>
        <div style={{ display: "flex", color: C.cream }}>{site}</div>
      </div>
    </div>
  );
}

export const siteHost = (url: string) => url.replace(/^https?:\/\//, "");
