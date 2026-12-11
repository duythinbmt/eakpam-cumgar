"use client";

import { useLinkStatus } from "next/link";
import { cn } from "@/lib/utils";

/**
 * Thin pulsing bar inside a nav <Link> while its navigation is pending.
 * Public pages have no loading.js (a second streamed Suspense boundary
 * delayed the first paint of the content), so this is the tap feedback.
 * Always rendered with a fixed size; only the opacity changes (no layout shift).
 */
export function PendingHint({ className }: { className?: string }) {
  const { pending } = useLinkStatus();
  return (
    <span
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-x-4 bottom-1 h-0.5 rounded-full bg-bazan opacity-0 transition-opacity",
        pending && "animate-pulse opacity-100",
        className,
      )}
    />
  );
}
