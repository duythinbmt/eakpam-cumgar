"use client";

import { useTranslations } from "next-intl";
import { ElephantDribble } from "@/components/brand/elephant-dribble";
import { cn } from "@/lib/utils";

/**
 * Loading picture: the elephant dribbling a ball, the same one the navigation
 * overlay shows. Needs no locale, so the root shell can use it before the
 * messages are known (it then passes both languages).
 */
export function DribblingView({ label, subLabel, className }: { label: string; subLabel?: string; className?: string }) {
  return (
    <div role="status" aria-live="polite" className={cn("flex flex-col items-center justify-center gap-2 py-16", className)}>
      <ElephantDribble className="w-40" />
      <p className="font-display text-base font-extrabold text-ink">
        <span className="dribble-dots">{label}</span>
      </p>
      {subLabel && <p className="-mt-1 text-sm font-medium text-ink-soft">{subLabel}</p>}
    </div>
  );
}

/**
 * Page-level loading state in the current language, so a slow page keeps one
 * loading animation from the tap until its data arrives.
 */
export function Dribbling({ className }: { className?: string }) {
  const t = useTranslations("brand");
  return <DribblingView label={t("dribbling")} className={className} />;
}
