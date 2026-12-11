import { ElephantMascot, type ElephantPose } from "@/components/brand/elephant-mascot";
import { cn } from "@/lib/utils";

/** Friendly empty state with the elephant mascot. */
export function EmptyState({
  message,
  pose = "waiting",
  action,
  className,
}: {
  message: string;
  pose?: ElephantPose;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center gap-4 rounded-2xl border-2 border-dashed border-border px-6 py-10 text-center",
        className,
      )}
    >
      <ElephantMascot pose={pose} className="w-36" />
      <p className="max-w-xs text-base font-medium text-ink-soft">{message}</p>
      {action}
    </div>
  );
}
