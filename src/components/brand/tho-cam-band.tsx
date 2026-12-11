import { useId } from "react";
import { cn } from "@/lib/utils";

/**
 * Original geometric band inspired by Ê Đê brocade: teeth (răng cưa),
 * diamonds (hình thoi) and small steps. Drawn from scratch, used sparingly
 * as a divider for header/footer and card borders.
 */
export function ThoCamBand({ className, height = 14 }: { className?: string; height?: number }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg
      aria-hidden="true"
      className={cn("block w-full text-espresso dark:text-crema", className)}
      height={height}
      preserveAspectRatio="none"
    >
      <defs>
        <pattern
          id={`thocam-${id}`}
          viewBox="0 0 48 16"
          width={48 * (height / 16)}
          height={height}
          patternUnits="userSpaceOnUse"
        >
            <rect y="0" width="48" height="1.5" fill="currentColor" />
            <rect y="14.5" width="48" height="1.5" fill="currentColor" />
            <polygon fill="var(--bazan)" points="0,1.5 4,5 8,1.5 12,5 16,1.5 20,5 24,1.5 28,5 32,1.5 36,5 40,1.5 44,5 48,1.5" />
            <polygon fill="var(--bazan)" points="0,14.5 4,11 8,14.5 12,11 16,14.5 20,11 24,14.5 28,11 32,14.5 36,11 40,14.5 44,11 48,14.5" />
            <polygon fill="var(--daquy)" points="24,3.5 29,8 24,12.5 19,8" />
            <polygon fill="currentColor" points="24,6 26,8 24,10 22,8" />
            <path fill="var(--ray)" d="M7 7h2V6h2v1h2v2h-2v1H9V9H7z" />
            <path fill="var(--ray)" d="M35 7h2V6h2v1h2v2h-2v1h-2V9h-2z" />
            <polygon fill="currentColor" points="0,6.5 1.5,8 0,9.5" />
            <polygon fill="currentColor" points="48,6.5 46.5,8 48,9.5" />
        </pattern>
      </defs>
      <rect width="100%" height={height} fill={`url(#thocam-${id})`} />
    </svg>
  );
}
