"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useTransition } from "react";
import { NativeSelect } from "@/components/ui/native-select";
import { cn } from "@/lib/utils";

/** Filters live in the URL (shareable); changing one resets to page 1. */
export function MatchFilters({
  years,
  seasons,
}: {
  years: number[];
  seasons: { id: string; name: string }[];
}) {
  const t = useTranslations("matches");
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();

  function set(name: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value);
    else next.delete(name);
    next.delete("page");
    if (name === "season") next.delete("year");
    if (name === "year") next.delete("season");
    startTransition(() => router.replace(`${pathname}${next.size ? `?${next}` : ""}`, { scroll: false }));
  }

  const period = params.get("season") ? `s:${params.get("season")}` : params.get("year") ? `y:${params.get("year")}` : "";

  return (
    <div className={cn("grid gap-2 sm:grid-cols-3", pending && "opacity-60")}>
      <NativeSelect
        aria-label={t("filterPeriod")}
        value={period}
        onChange={(e) => {
          const v = e.target.value;
          if (v.startsWith("s:")) set("season", v.slice(2));
          else if (v.startsWith("y:")) set("year", v.slice(2));
          else {
            set("season", "");
          }
        }}
      >
        <option value="">{t("allTime")}</option>
        {seasons.length > 0 && (
          <optgroup label={t("seasons")}>
            {seasons.map((s) => (
              <option key={s.id} value={`s:${s.id}`}>
                {s.name}
              </option>
            ))}
          </optgroup>
        )}
        <optgroup label={t("years")}>
          {years.map((y) => (
            <option key={y} value={`y:${y}`}>
              {y}
            </option>
          ))}
        </optgroup>
      </NativeSelect>
      <NativeSelect aria-label={t("filterType")} value={params.get("type") ?? ""} onChange={(e) => set("type", e.target.value)}>
        <option value="">{t("allTypes")}</option>
        {(["friendly", "internal", "tournament"] as const).map((v) => (
          <option key={v} value={v}>
            {t(`types.${v}`)}
          </option>
        ))}
      </NativeSelect>
      <NativeSelect aria-label={t("filterResult")} value={params.get("result") ?? ""} onChange={(e) => set("result", e.target.value)}>
        <option value="">{t("allResults")}</option>
        {(["W", "D", "L"] as const).map((v) => (
          <option key={v} value={v}>
            {t(`result.${v}`)}
          </option>
        ))}
      </NativeSelect>
    </div>
  );
}
