import { cn } from "@/lib/utils";

export type ElephantPose = "waiting" | "lost" | "celebrating" | "sleeping";

const INK = "currentColor";
const SKIN = "var(--elephant-skin, #d9cbb6)";
const EAR = "var(--elephant-ear, #c9b49a)";

/** Trunk drawn as an outlined tube: thick ink stroke under a thinner skin stroke. */
function Trunk({ d }: { d: string }) {
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke={INK} strokeWidth="10" />
      <path d={d} stroke={SKIN} strokeWidth="5" />
    </g>
  );
}

function Leg({ x, y, h, back = false }: { x: number; y: number; h: number; back?: boolean }) {
  return (
    <g>
      <rect x={x} y={y} width="11" height={h} rx="3.5" fill={back ? EAR : SKIN} stroke={INK} strokeWidth="2.5" />
      <path d={`M${x + 2.5} ${y + h - 2.5}h6`} stroke={INK} strokeWidth="1.5" strokeLinecap="round" />
    </g>
  );
}

/**
 * Original geometric line-art baby elephant, 4 poses.
 * waiting = empty state · lost = 404 · celebrating = saved · sleeping = no data.
 * Decorative unless `title` is given.
 */
export function ElephantMascot({
  pose = "waiting",
  title,
  className,
}: {
  pose?: ElephantPose;
  title?: string;
  className?: string;
}) {
  const sleeping = pose === "sleeping";
  const bodyY = sleeping ? 54 : 44;
  const legH = sleeping ? 7 : 18;
  const headTransform =
    pose === "lost" ? "rotate(-12 42 42)" : sleeping ? "translate(2 12)" : undefined;

  const trunk = {
    waiting: "M25 47 C17 55 17 66 24 70 C28 72 31 69 29 66",
    lost: "M25 48 C21 57 21 66 23 74",
    celebrating: "M25 38 C15 32 12 20 18 11 C20 8 24 9 23 12",
    sleeping: "M25 48 C18 56 14 64 20 68 L31 68",
  }[pose];

  return (
    <svg
      viewBox="0 0 130 100"
      className={cn("h-auto w-40 text-espresso dark:text-cream", className)}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      {/* ground shadow */}
      <ellipse cx="68" cy="92" rx="40" ry="4" fill={INK} opacity="0.12" />

      {/* back legs */}
      {!sleeping && (
        <>
          <Leg x={62} y={bodyY + 22} h={legH} back />
          <Leg x={90} y={bodyY + 22} h={legH} back />
        </>
      )}

      {/* tail */}
      <path
        d={`M104 ${bodyY + 10} q9 3 8 13`}
        fill="none"
        stroke={INK}
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path d={`M110 ${bodyY + 22} l4 4 l-5 1 z`} fill={INK} />

      {/* body: a softened hexagon for the geometric look */}
      <path
        d={`M54 ${bodyY} H94 L108 ${bodyY + 14} V${bodyY + 24} L100 ${bodyY + 32} H52 L44 ${bodyY + 22} V${bodyY + 10} Z`}
        fill={SKIN}
        stroke={INK}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      {/* brocade saddle blanket */}
      <path
        d={`M64 ${bodyY} H90 L88 ${bodyY + 14} H66 Z`}
        fill="var(--bazan)"
        stroke={INK}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d={`M68 ${bodyY + 7} l4 -3 l4 3 l4 -3 l4 3 l4 -3`}
        fill="none"
        stroke="var(--daquy)"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />

      {/* front legs */}
      {sleeping ? (
        <>
          <rect x="50" y={bodyY + 27} width="20" height="8" rx="4" fill={SKIN} stroke={INK} strokeWidth="2.5" />
          <rect x="82" y={bodyY + 27} width="20" height="8" rx="4" fill={SKIN} stroke={INK} strokeWidth="2.5" />
        </>
      ) : (
        <>
          <Leg x={pose === "celebrating" ? 48 : 52} y={bodyY + (pose === "celebrating" ? 18 : 22)} h={legH} />
          <Leg x={80} y={bodyY + 22} h={legH} />
        </>
      )}

      {/* head group */}
      <g transform={headTransform}>
        <Trunk d={trunk} />
        <circle cx="40" cy="38" r="19" fill={SKIN} stroke={INK} strokeWidth="2.5" />
        {/* geometric ear */}
        <path d="M46 22 L64 20 L69 37 L61 52 L48 49 Z" fill={EAR} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M52 27 L62 26 L65 37 L59 46" fill="none" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" opacity="0.5" />
        {/* tusk */}
        <path d="M30 50 q-5 3 -8 1" fill="none" stroke="#fffdf7" strokeWidth="3" strokeLinecap="round" />
        {/* cheek */}
        <circle cx="38" cy="45" r="3.2" fill="var(--daquy)" opacity="0.55" />
        {/* eye */}
        {pose === "celebrating" ? (
          <path d="M30 37 q3.5 -4 7 0" fill="none" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
        ) : sleeping ? (
          <path d="M30 37 q3.5 3.5 7 0" fill="none" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
        ) : (
          <>
            <circle cx="33.5" cy="36" r="2.6" fill={INK} />
            <circle cx="34.4" cy="35.1" r="0.9" fill="#fffdf7" />
          </>
        )}
        {pose === "lost" && (
          <path d="M29 30 l8 -2" stroke={INK} strokeWidth="2" strokeLinecap="round" />
        )}
      </g>

      {/* pose extras */}
      {pose === "waiting" && (
        <g transform="translate(14 78)">
          <circle r="8" fill="#fffdf7" stroke={INK} strokeWidth="2.2" />
          <path d="M0 -3.5 L3.3 -1 L2 3 H-2 L-3.3 -1 Z" fill={INK} />
        </g>
      )}
      {pose === "lost" && (
        <path
          d="M10 18 q0 -8 8 -8 q8 0 8 7 q0 5 -6 7 v4 M20 33 v1"
          fill="none"
          stroke="var(--bazan)"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {pose === "celebrating" && (
        <g strokeLinecap="round">
          <polygon points="10,26 13,29 10,32 7,29" fill="var(--daquy)" />
          <polygon points="34,6 37,9 34,12 31,9" fill="var(--bazan)" />
          <polygon points="6,8 8,10 6,12 4,10" fill="var(--ray)" />
          <path d="M26 4 l2 -3 M14 16 l-3 -2 M28 22 l3 -1" stroke="var(--daquy)" strokeWidth="2.2" />
        </g>
      )}
      {sleeping && (
        <g fill={INK} fontFamily="var(--font-numeric)" fontWeight="800">
          <text x="8" y="40" fontSize="12">z</text>
          <text x="15" y="30" fontSize="15">z</text>
          <text x="24" y="18" fontSize="18">Z</text>
        </g>
      )}
    </svg>
  );
}
