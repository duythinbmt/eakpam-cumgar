import { useId } from "react";
import { cn } from "@/lib/utils";

export type KitPattern = "plain" | "stripes" | "hoops" | "halves" | "sash";

const SHIRT =
  "M30 9 L42 4 Q50 13 58 4 L70 9 L95 23 L85 42 L74 36 L74 106 L26 106 L26 36 L15 42 L5 23 Z";

/**
 * Football shirt drawn from the kit's colours and pattern, with number and
 * name. Used on the tactics board, player cards and share images.
 */
export function KitShirt({
  primary = "#B5452A",
  secondary = "#F4ECDF",
  numberColor = "#FFFFFF",
  pattern = "plain",
  number,
  name,
  title,
  className,
}: {
  primary?: string;
  secondary?: string;
  numberColor?: string;
  pattern?: KitPattern;
  number?: number | string | null;
  name?: string | null;
  title?: string;
  className?: string;
}) {
  const id = useId().replace(/:/g, "");
  const clip = `kit-clip-${id}`;
  const shortName = name ? name.trim().split(/\s+/).pop()?.toUpperCase() : undefined;

  return (
    <svg
      viewBox="0 0 100 110"
      className={cn("h-auto w-20", className)}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      <defs>
        <clipPath id={clip}>
          <path d={SHIRT} />
        </clipPath>
      </defs>

      <g clipPath={`url(#${clip})`}>
        <rect width="100" height="110" fill={primary} />
        {pattern === "stripes" &&
          [18, 34, 50, 66, 82].map((x) => <rect key={x} x={x - 4} y="0" width="8" height="110" fill={secondary} />)}
        {pattern === "hoops" &&
          [30, 52, 74, 96].map((y) => <rect key={y} x="0" y={y} width="100" height="10" fill={secondary} />)}
        {pattern === "halves" && <rect x="50" y="0" width="50" height="110" fill={secondary} />}
        {pattern === "sash" && <polygon points="22,0 40,0 100,82 100,104" fill={secondary} />}
        {/* subtle fabric shading */}
        <rect x="26" y="36" width="10" height="70" fill="#000" opacity="0.06" />
        <rect x="64" y="36" width="10" height="70" fill="#000" opacity="0.06" />
        {/* sleeve cuffs */}
        <path d="M15 42 L5 23 L8 21 L18 40 Z M85 42 L95 23 L92 21 L82 40 Z" fill={secondary} opacity="0.9" />
      </g>

      <path d={SHIRT} fill="none" stroke="var(--kit-outline, #24160f)" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M42 4 Q50 15 58 4" fill="none" stroke="var(--kit-outline, #24160f)" strokeWidth="2.5" strokeLinecap="round" />

      {shortName && (
        <text
          x="50"
          y="45"
          textAnchor="middle"
          fontSize={shortName.length > 8 ? 7 : 9}
          fontWeight="700"
          letterSpacing="1"
          fill={numberColor}
          stroke="#24160f"
          strokeWidth="1.2"
          paintOrder="stroke"
          fontFamily="var(--font-numeric)"
        >
          {shortName}
        </text>
      )}
      {number !== undefined && number !== null && number !== "" && (
        <text
          x="50"
          y={shortName ? 86 : 80}
          textAnchor="middle"
          fontSize="40"
          fontWeight="800"
          fill={numberColor}
          stroke="#24160f"
          strokeWidth="2.5"
          paintOrder="stroke"
          fontFamily="var(--font-numeric)"
        >
          {number}
        </text>
      )}
    </svg>
  );
}
