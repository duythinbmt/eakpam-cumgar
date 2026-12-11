import { C } from "./colors";

/**
 * The elephant mark: a front-facing geometric baby elephant head on an
 * espresso badge with a brocade (thổ cẩm) zig-zag. Pure SVG, no CSS
 * variables or text, so it renders in next/og (app icons, share images).
 * `safe` shrinks the head into the inner 80% for maskable icons.
 */
export function ElephantMark({ size, safe = false, rounded = true }: { size: number; safe?: boolean; rounded?: boolean }) {
  const s = safe ? 0.72 : 0.9;
  const o = (100 - 100 * s) / 2;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100">
      <rect width="100" height="100" rx={rounded ? 22 : 0} fill={C.espresso} />
      <g transform={`translate(${o} ${o}) scale(${s})`}>
        {/* dã quỳ sun behind the head */}
        <circle cx="50" cy="44" r="33" fill={C.bazan} />
        {/* ears */}
        <path d="M34 30 C14 18 4 36 10 54 C14 66 26 68 34 60 Z" fill={C.ear} stroke={C.espresso} strokeWidth="3" strokeLinejoin="round" />
        <path d="M66 30 C86 18 96 36 90 54 C86 66 74 68 66 60 Z" fill={C.ear} stroke={C.espresso} strokeWidth="3" strokeLinejoin="round" />
        <path d="M30 38 C20 34 15 44 18 52" fill="none" stroke={C.bazan} strokeWidth="2.5" strokeLinecap="round" />
        <path d="M70 38 C80 34 85 44 82 52" fill="none" stroke={C.bazan} strokeWidth="2.5" strokeLinecap="round" />
        {/* head */}
        <path d="M50 18 C66 18 72 30 70 44 C68 56 60 60 56 62 L44 62 C40 60 32 56 30 44 C28 30 34 18 50 18 Z" fill={C.skin} stroke={C.espresso} strokeWidth="3" strokeLinejoin="round" />
        {/* trunk: ink tube with skin core, curling up at the tip */}
        <path d="M50 58 C50 70 48 80 56 86 C61 89 66 86 64 81" fill="none" stroke={C.espresso} strokeWidth="12" strokeLinecap="round" />
        <path d="M50 58 C50 70 48 80 56 86 C61 89 66 86 64 81" fill="none" stroke={C.skin} strokeWidth="6.5" strokeLinecap="round" />
        {/* tusks */}
        <path d="M42 60 C40 66 41 70 44 72" fill="none" stroke={C.blossom} strokeWidth="3.5" strokeLinecap="round" />
        <path d="M58 60 C60 66 59 70 56 72" fill="none" stroke={C.blossom} strokeWidth="3.5" strokeLinecap="round" />
        {/* eyes + brocade diamond on the forehead */}
        <circle cx="42" cy="40" r="3" fill={C.espresso} />
        <circle cx="58" cy="40" r="3" fill={C.espresso} />
        <polygon points="50,24 54,29 50,34 46,29" fill={C.daquy} stroke={C.espresso} strokeWidth="1.5" />
      </g>
      {/* brocade zig-zag along the bottom */}
      <polygon
        points="0,100 0,92 6.25,86 12.5,92 18.75,86 25,92 31.25,86 37.5,92 43.75,86 50,92 56.25,86 62.5,92 68.75,86 75,92 81.25,86 87.5,92 93.75,86 100,92 100,100"
        fill={C.daquy}
        opacity={rounded ? 0 : 1}
      />
    </svg>
  );
}
