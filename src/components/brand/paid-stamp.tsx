import { cn } from "@/lib/utils";

/** Coffee-export style rubber stamp: paid (ray green) / unpaid (dashed bazan). */
export function PaidStamp({
  paid,
  label,
  animate = false,
  className,
}: {
  paid: boolean;
  label: string;
  animate?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex -rotate-6 select-none items-center gap-1.5 rounded-md border-2 px-2.5 py-1 font-numeric text-sm font-bold uppercase tracking-[0.12em]",
        paid
          ? "border-double border-[3px] border-ray bg-ray/10 text-ray"
          : "border-dashed border-bazan text-bazan",
        animate && "animate-stamp-in",
        className,
      )}
    >
      <svg viewBox="0 0 12 12" className="size-3" aria-hidden="true">
        {paid ? (
          <path d="M2 6.5 4.8 9 10 3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        ) : (
          <circle cx="6" cy="6" r="3.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
        )}
      </svg>
      {label}
    </span>
  );
}
