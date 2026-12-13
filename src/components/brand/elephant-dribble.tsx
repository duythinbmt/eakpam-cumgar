import { cn } from "@/lib/utils";

const INK = "currentColor";
const SKIN = "var(--elephant-skin, #d9cbb6)";
const EAR = "var(--elephant-ear, #c9b49a)";

/** A leg that swings from the hip (the top of the rect). */
function Leg({ x, y, back = false, className }: { x: number; y: number; back?: boolean; className: string }) {
  return (
    <g className={className}>
      <rect x={x} y={y} width="11" height="18" rx="3.5" fill={back ? EAR : SKIN} stroke={INK} strokeWidth="2.5" />
      <path d={`M${x + 2.5} ${y + 15.5}h6`} stroke={INK} strokeWidth="1.5" strokeLinecap="round" />
    </g>
  );
}

/**
 * The mascot baby elephant trotting left and dribbling a ball with its trunk.
 * Used as the "loading" animation. Animations live in globals.css (dribble-*);
 * with reduced motion it stays still, which still reads as "busy".
 */
export function ElephantDribble({ className }: { className?: string }) {
  return (
    <svg
      viewBox="-10 6 150 84"
      className={cn("h-auto w-40 overflow-visible text-espresso dark:text-cream", className)}
      aria-hidden="true"
    >
      {/* pitch line running past (the elephant moves left) */}
      <line x1="-14" y1="86" x2="146" y2="86" stroke={INK} strokeWidth="2" strokeLinecap="round" strokeDasharray="10 8" opacity="0.35" className="dribble-ground" />

      {/* dust kicked up behind */}
      <g fill={INK} opacity="0.25">
        <circle cx="112" cy="80" r="3" className="dribble-dust" />
        <circle cx="118" cy="77" r="2.2" className="dribble-dust [animation-delay:180ms]" />
      </g>

      <g className="dribble-bob">
        {/* back legs (swing opposite to the front ones) */}
        <Leg x={62} y={66} back className="dribble-leg-b" />
        <Leg x={90} y={66} back className="dribble-leg-a" />

        {/* tail */}
        <path d="M104 54 q9 3 8 13" fill="none" stroke={INK} strokeWidth="2.5" strokeLinecap="round" className="dribble-tail" />

        {/* body */}
        <path d="M54 44 H94 L108 58 V68 L100 76 H52 L44 66 V54 Z" fill={SKIN} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
        {/* brocade saddle blanket */}
        <path d="M64 44 H90 L88 58 H66 Z" fill="var(--bazan)" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
        <path d="M68 51 l4 -3 l4 3 l4 -3 l4 3 l4 -3" fill="none" stroke="var(--daquy)" strokeWidth="1.8" strokeLinejoin="round" />

        {/* front legs */}
        <Leg x={52} y={66} className="dribble-leg-a" />
        <Leg x={80} y={66} className="dribble-leg-b" />

        {/* head + trunk, nodding to tap the ball */}
        <g className="dribble-head">
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d="M25 47 C17 55 15 66 20 72 C23 75 27 74 27 71" stroke={INK} strokeWidth="10" />
            <path d="M25 47 C17 55 15 66 20 72 C23 75 27 74 27 71" stroke={SKIN} strokeWidth="5" />
          </g>
          <circle cx="40" cy="38" r="19" fill={SKIN} stroke={INK} strokeWidth="2.5" />
          <path d="M46 22 L64 20 L69 37 L61 52 L48 49 Z" fill={EAR} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" className="dribble-ear" />
          <path d="M52 27 L62 26 L65 37 L59 46" fill="none" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" opacity="0.5" />
          <path d="M30 50 q-5 3 -8 1" fill="none" stroke="#fffdf7" strokeWidth="3" strokeLinecap="round" />
          <circle cx="38" cy="45" r="3.2" fill="var(--daquy)" opacity="0.55" />
          {/* focused eye on the ball */}
          <circle cx="33.5" cy="37" r="2.6" fill={INK} />
          <circle cx="33" cy="37.8" r="0.9" fill="#fffdf7" />
          <path d="M29 31.5 l8 1" stroke={INK} strokeWidth="2" strokeLinecap="round" />
        </g>
      </g>

      {/* the ball: pushed ahead, rolling and hopping */}
      <g transform="translate(10 76)">
        <ellipse cy="9" rx="7" ry="1.6" fill={INK} opacity="0.18" className="dribble-ball-shadow" />
        <g className="dribble-ball">
          <g className="dribble-spin">
            <circle r="8" fill="#fffdf7" stroke={INK} strokeWidth="2.2" />
            <path d="M0 -3.5 L3.3 -1 L2 3 H-2 L-3.3 -1 Z" fill={INK} />
            <path d="M0 -3.5 V-8 M3.3 -1 L7.6 -2.4 M2 3 L4.6 6.5 M-2 3 L-4.6 6.5 M-3.3 -1 L-7.6 -2.4" stroke={INK} strokeWidth="1.3" />
          </g>
        </g>
      </g>
    </svg>
  );
}
