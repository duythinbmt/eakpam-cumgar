import { cn } from "@/lib/utils";

/** One roasted coffee bean. Used as the goal marker. */
export function CoffeeBean({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cn("size-5", className)} aria-hidden="true">
      <g transform="rotate(32 12 12)">
        <ellipse cx="12" cy="12" rx="7" ry="10" fill="#5a3a26" stroke="var(--bean-outline, transparent)" strokeWidth="1.2" />
        <ellipse cx="10" cy="9" rx="2.2" ry="4" fill="#fffdf7" opacity="0.18" />
        <path d="M12 2.5c-3 5 3 13 0 19" fill="none" stroke="#24160f" strokeWidth="1.8" strokeLinecap="round" />
      </g>
    </svg>
  );
}
