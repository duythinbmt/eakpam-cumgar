import { cn } from "@/lib/utils";

/** An elephant footprint: a round pad with four toenails. */
function Footprint({ state }: { state: "done" | "current" | "todo" }) {
  return (
    <svg viewBox="0 0 32 32" className="size-8" aria-hidden="true">
      <g
        fill={state === "done" ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth={state === "todo" ? 1.6 : 2.2}
        strokeDasharray={state === "todo" ? "2.5 2.5" : undefined}
      >
        <path d="M16 11c6.5 0 10 4.6 10 10 0 5.3-4.4 8-10 8S6 26.3 6 21c0-5.4 3.5-10 10-10z" />
        <ellipse cx="7.5" cy="9.5" rx="2.6" ry="3.2" />
        <ellipse cx="13" cy="5.5" rx="2.6" ry="3.2" />
        <ellipse cx="19" cy="5.5" rx="2.6" ry="3.2" />
        <ellipse cx="24.5" cy="9.5" rx="2.6" ry="3.2" />
      </g>
    </svg>
  );
}

/**
 * Match-sheet progress shown as elephant footprints. A step is "done" when
 * its block is valid; the current step is ringed.
 */
export function FootprintStepper({
  steps,
  current,
  done = [],
  label,
  progressLabel,
  className,
}: {
  steps: string[];
  current: number;
  done?: number[];
  label: string;
  progressLabel: string;
  className?: string;
}) {
  return (
    <nav aria-label={label} className={cn("w-full", className)}>
      <ol className="flex items-start justify-between gap-1">
        {steps.map((step, i) => {
          const state = done.includes(i) ? "done" : i === current ? "current" : "todo";
          return (
            <li key={step} className="flex flex-1 flex-col items-center gap-1 text-center">
              <span
                className={cn(
                  "flex size-11 items-center justify-center rounded-full transition-colors",
                  state === "done" && "text-roast dark:text-crema",
                  state === "current" && "bg-bazan/10 text-bazan ring-2 ring-bazan",
                  state === "todo" && "text-muted-foreground",
                  i % 2 === 1 && "translate-y-1.5",
                )}
                aria-current={i === current ? "step" : undefined}
              >
                <Footprint state={state} />
              </span>
              <span
                className={cn(
                  "hidden text-xs font-medium sm:block",
                  state === "todo" ? "text-muted-foreground" : "text-ink",
                )}
              >
                {step}
              </span>
            </li>
          );
        })}
      </ol>
      <p className="mt-2 text-center text-sm font-semibold sm:hidden">
        {progressLabel} · {steps[current]}
      </p>
    </nav>
  );
}
