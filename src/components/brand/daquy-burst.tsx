"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

const PETALS = 14;

/**
 * Wild sunflower (dã quỳ) burst. Change `trigger` (e.g. a counter) to play it
 * once. Purely decorative; hidden instantly for prefers-reduced-motion.
 */
export function DaQuyBurst({
  trigger,
  playOnMount = false,
  className,
}: {
  trigger: number;
  /** Also play once when the component first appears. */
  playOnMount?: boolean;
  className?: string;
}) {
  // The burst plays while `trigger` differs from the last finished one.
  const [finished, setFinished] = useState(playOnMount ? Number.NaN : trigger);
  const playing = trigger !== finished ? trigger : null;

  useEffect(() => {
    if (trigger === finished) return;
    const timer = setTimeout(() => setFinished(trigger), 1000);
    return () => clearTimeout(timer);
  }, [trigger, finished]);

  if (playing === null) return null;

  return (
    <span
      key={playing}
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-0 flex items-center justify-center", className)}
    >
      {Array.from({ length: PETALS }, (_, i) => (
        <svg
          key={i}
          viewBox="0 0 10 24"
          className="absolute h-6 w-2.5 origin-bottom"
          style={
            {
              "--angle": `${(360 / PETALS) * i}deg`,
              "--distance": `${48 + (i % 3) * 14}px`,
              animation: "petal-out 900ms cubic-bezier(0.2, 0.7, 0.3, 1) forwards",
              translate: "0 -50%",
            } as React.CSSProperties
          }
        >
          <path d="M5 0C9 6 9 16 5 24 1 16 1 6 5 0z" fill="var(--daquy)" />
        </svg>
      ))}
      <span className="size-5 rounded-full border-2 border-espresso bg-roast" />
    </span>
  );
}
