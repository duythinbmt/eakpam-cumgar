import { KitShirt } from "@/components/brand/kit-shirt";
import type { KitColors } from "@/lib/lineup-view";
import { cn } from "@/lib/utils";

/**
 * Tactics pitch. "portrait" always stands upright (our goal at the bottom);
 * "responsive" is portrait on phones and turns landscape from md up (our
 * goal on the left). Formation coordinates are portrait percentages.
 */
export type PitchOrientation = "portrait" | "responsive";

export function Pitch({
  orientation = "responsive",
  label,
  className,
  children,
}: {
  orientation?: PitchOrientation;
  label?: string;
  className?: string;
  children?: React.ReactNode;
}) {
  const responsive = orientation === "responsive";
  return (
    <div
      role={label ? "group" : undefined}
      aria-label={label}
      className={cn(
        "relative isolate w-full overflow-hidden rounded-2xl border-4 border-espresso shadow-[4px_4px_0_0_var(--color-espresso)] dark:border-crema/40 dark:shadow-none",
        "aspect-[3/4] pitch-farm",
        responsive && "md:aspect-[4/3] md:pitch-farm-x",
        className,
      )}
    >
      <PitchLines className={cn(responsive && "md:hidden")} />
      {responsive && <PitchLines landscape className="hidden md:block" />}
      {children}
    </div>
  );
}

/** White pitch markings, drawn for a 75×100 portrait (or 100×75 landscape) box. */
function PitchLines({ landscape = false, className }: { landscape?: boolean; className?: string }) {
  // Portrait coordinates; landscape maps (x, y) -> (100 - y, x).
  const r = (x: number, y: number, w: number, h: number) =>
    landscape ? { x: 100 - y - h, y: x, width: h, height: w } : { x, y, width: w, height: h };
  const c = (x: number, y: number) => (landscape ? { cx: 100 - y, cy: x } : { cx: x, cy: y });
  const line = landscape ? { x1: 50, y1: 3, x2: 50, y2: 72 } : { x1: 3, y1: 50, x2: 72, y2: 50 };

  return (
    <svg
      viewBox={landscape ? "0 0 100 75" : "0 0 75 100"}
      preserveAspectRatio="none"
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-0 -z-10 size-full", className)}
      fill="none"
      stroke="rgb(255 253 247 / 0.6)"
      strokeWidth="0.5"
    >
      <rect {...r(3, 3, 69, 94)} />
      <line {...line} />
      <circle {...c(37.5, 50)} r="9" />
      <circle {...c(37.5, 50)} r="0.7" fill="rgb(255 253 247 / 0.6)" />
      {/* their box (top) and ours (bottom) */}
      <rect {...r(17.5, 3, 40, 15)} />
      <rect {...r(28.5, 3, 18, 6)} />
      <rect {...r(17.5, 82, 40, 15)} />
      <rect {...r(28.5, 91, 18, 6)} />
      <circle {...c(37.5, 13)} r="0.6" fill="rgb(255 253 247 / 0.6)" />
      <circle {...c(37.5, 87)} r="0.6" fill="rgb(255 253 247 / 0.6)" />
      <rect {...r(32, 1, 11, 2)} />
      <rect {...r(32, 97, 11, 2)} />
    </svg>
  );
}

/** CSS variables placing a spot at formation coordinates in both orientations. */
export function spotStyle(x: number, y: number): React.CSSProperties {
  return {
    "--px": `${x}%`,
    "--py": `${y}%`,
    "--lx": `${100 - y}%`,
    "--ly": `${x}%`,
  } as React.CSSProperties;
}

export function spotClass(orientation: PitchOrientation) {
  return cn(
    "absolute -translate-x-1/2 -translate-y-1/2 left-(--px) top-(--py)",
    orientation === "responsive" && "md:left-(--lx) md:top-(--ly)",
  );
}

const SHORT = (name: string) => {
  const parts = name.trim().split(/\s+/);
  return parts.length > 1 ? parts.slice(-1)[0] : name.trim();
};

/** A shirt with number and name under it; an empty spot shows its position key. */
export function SpotFace({
  kit,
  number,
  name,
  slotLabel,
  empty = false,
  dense = false,
  highlight = false,
}: {
  kit: KitColors;
  number: number | null;
  name: string | null;
  slotLabel: string;
  empty?: boolean;
  dense?: boolean;
  highlight?: boolean;
}) {
  if (empty) {
    return (
      <span
        className={cn(
          "flex flex-col items-center justify-center rounded-full border-2 border-dashed border-cream/70 bg-espresso/25 font-numeric font-bold text-cream",
          dense ? "size-9 text-[0.65rem]" : "size-11 text-xs sm:size-12",
          highlight && "border-solid border-daquy bg-daquy/30",
        )}
      >
        {slotLabel}
      </span>
    );
  }
  return (
    <span className="flex flex-col items-center">
      <KitShirt
        {...kit}
        number={number ?? undefined}
        className={cn(
          "drop-shadow-[0_2px_0_rgb(0_0_0_/_0.35)] [--kit-outline:#1a100b]",
          dense ? "w-8 sm:w-9" : "w-10 sm:w-12",
          highlight && "drop-shadow-[0_0_6px_var(--color-daquy)]",
        )}
      />
      <span
        className={cn(
          "-mt-0.5 max-w-[5.5rem] truncate rounded-md bg-espresso/85 px-1.5 leading-tight font-semibold text-cream",
          dense ? "text-[0.6rem]" : "text-[0.7rem] sm:text-xs",
          !name && "italic opacity-70",
        )}
      >
        {name ? SHORT(name) : slotLabel}
      </span>
    </span>
  );
}
