import { cn } from "@/lib/utils";

/** Phin filter with rising steam. Used for loading states. */
export function PhinIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={cn("size-14", className)} aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <path className="animate-steam" d="M26 10c-2 3 2 5 0 8" />
        <path className="animate-steam [animation-delay:400ms]" d="M33 8c-2 3 2 5 0 8" />
        <path className="animate-steam [animation-delay:800ms]" d="M40 10c-2 3 2 5 0 8" />
        <path d="M18 24h28l-3 12H21z" />
        <path d="M14 36h36" />
        <path d="M22 40h20l-2 14H24z" fill="var(--bazan)" fillOpacity="0.15" />
        <path d="M42 44h4a3 3 0 0 1 0 6h-5" />
      </g>
    </svg>
  );
}

/**
 * Loading indicator. `label` comes from messages (brand.loading). When no
 * locale is known yet (root shell), it shows both languages.
 */
export function Brewing({ label, className }: { label?: string; className?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn("flex flex-col items-center justify-center gap-3 py-16 text-ink-soft", className)}
    >
      <PhinIcon className="text-roast dark:text-crema" />
      <p className="text-sm font-medium">{label ?? "Đang pha phin… · Brewing the phin…"}</p>
    </div>
  );
}
