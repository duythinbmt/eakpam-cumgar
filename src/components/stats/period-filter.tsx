"use client";

import { CalendarRange } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useTransition } from "react";
import { NativeSelect } from "@/components/ui/native-select";
import { cn } from "@/lib/utils";

/** Toàn thời gian / Năm / Mùa giải, kept in ?period= so links keep the filter. */
export function PeriodFilter({ years, seasons, className }: { years: number[]; seasons: { id: string; name: string }[]; className?: string }) {
  const t = useTranslations("period");
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const value = params.get("period") ?? "all";

  return (
    <div className={cn("flex items-center gap-2", pending && "opacity-60", className)}>
      <CalendarRange className="size-5 shrink-0 text-ink-soft" aria-hidden="true" />
      <NativeSelect
        aria-label={t("label")}
        value={value}
        className="min-w-48 flex-1"
        onChange={(e) => {
          const next = new URLSearchParams(params);
          if (e.target.value === "all") next.delete("period");
          else next.set("period", e.target.value);
          startTransition(() => router.replace(`${pathname}${next.size ? `?${next}` : ""}`, { scroll: false }));
        }}
      >
        <option value="all">{t("all")}</option>
        {seasons.length > 0 && (
          <optgroup label={t("seasons")}>
            {seasons.map((s) => (
              <option key={s.id} value={`s${s.id}`}>
                {s.name}
              </option>
            ))}
          </optgroup>
        )}
        {years.length > 0 && (
          <optgroup label={t("years")}>
            {years.map((y) => (
              <option key={y} value={`y${y}`}>
                {t("year", { year: y })}
              </option>
            ))}
          </optgroup>
        )}
      </NativeSelect>
    </div>
  );
}
