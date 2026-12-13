"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { OriginCard, type OriginCardKit } from "@/components/player/origin-card";
import { EmptyState } from "@/components/states/empty-state";
import { Switch } from "@/components/ui/switch";
import type { SquadPlayer } from "@/lib/public-data";
import { POSITIONS, type Position } from "@/lib/schemas/player";
import { cn } from "@/lib/utils";

type StatusFilter = "all" | "active" | "paused";

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "inline-flex h-11 shrink-0 items-center rounded-full border-2 px-4 text-sm font-semibold",
        active ? "border-espresso bg-espresso text-cream dark:border-cream dark:bg-cream dark:text-espresso" : "border-border bg-card",
      )}
    >
      {children}
    </button>
  );
}

export function SquadGrid({ players, referenceYear, kit, teamSlug }: { players: SquadPlayer[]; referenceYear: number; kit: OriginCardKit; teamSlug: string }) {
  const t = useTranslations("squad");
  const tPos = useTranslations("positions");
  const [position, setPosition] = useState<Position | "all">("all");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [showLeft, setShowLeft] = useState(false);

  const visible = useMemo(
    () =>
      players.filter((p) => {
        if (p.status === "left") return showLeft;
        if (status !== "all" && p.status !== status) return false;
        return position === "all" || p.position === position;
      }),
    [players, position, status, showLeft],
  );

  return (
    <div className="space-y-5">
      <div className="space-y-3">
        <div role="group" aria-label={t("filterPosition")} className="flex gap-2 overflow-x-auto pb-1">
          <Chip active={position === "all"} onClick={() => setPosition("all")}>
            {t("allPositions")}
          </Chip>
          {POSITIONS.map((p) => (
            <Chip key={p} active={position === p} onClick={() => setPosition(p)}>
              {tPos(p)}
            </Chip>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div role="group" aria-label={t("filterStatus")} className="flex gap-2">
            {(["all", "active", "paused"] as const).map((s) => (
              <Chip key={s} active={status === s} onClick={() => setStatus(s)}>
                {t(`status.${s}`)}
              </Chip>
            ))}
          </div>
          <label className="ml-auto flex h-11 items-center gap-3 text-sm font-semibold">
            <Switch checked={showLeft} onCheckedChange={setShowLeft} />
            {t("showLeft")}
          </label>
        </div>
      </div>

      <p className="sr-only" role="status">
        {t("count", { count: visible.length })}
      </p>

      {visible.length === 0 ? (
        <EmptyState message={players.length === 0 ? t("empty") : t("noResults")} />
      ) : (
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((p) => (
            <li key={p.id} className={cn(p.status === "left" && "opacity-60 grayscale")}>
              <Link href={`/${teamSlug}/players/${p.id}`} className="block rounded-xl transition-transform hover:-translate-y-0.5 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none">
              <OriginCard
                compact
                referenceYear={referenceYear}
                kit={kit}
                player={{
                  number: p.number,
                  fullName: p.fullName,
                  displayName: p.displayName,
                  birthYear: p.birthYear,
                  origin: p.origin,
                  position: p.position,
                  foot: p.foot,
                  avatarUrl: p.avatarUrl,
                  stats: p.stats,
                }}
              />
              </Link>
              {p.status !== "active" && (
                <p className="label-caps mt-2 text-center text-ink-soft">{t(`badge.${p.status}`)}</p>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
