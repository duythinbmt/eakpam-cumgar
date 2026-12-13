import Image from "next/image";
import { useFormatter, useTranslations } from "next-intl";
import { KitShirt, type KitPattern } from "@/components/brand/kit-shirt";
import { ThoCamBand } from "@/components/brand/tho-cam-band";
import { DEFAULT_ORIGIN } from "@/lib/player-origin";
import { cn } from "@/lib/utils";

export type OriginCardPlayer = {
  number?: number | null;
  fullName: string;
  displayName?: string | null;
  birthYear?: number | null;
  position?: "GK" | "DF" | "MF" | "FW" | null;
  foot?: "right" | "left" | "both" | null;
  /** Where the player is from; empty = the team's home. */
  origin?: string | null;
  stats?: { matches: number; goals: number; attendancePct: number };
  avatarUrl?: string | null;
};

export type OriginCardKit = {
  primary: string;
  secondary: string;
  numberColor: string;
  pattern: KitPattern;
};

/**
 * Player card styled like a specialty coffee bag label: every player is a
 * "lot" with its own origin. `referenceYear` is passed in (no Date() here,
 * so the card can be prerendered).
 */
export function OriginCard({
  player,
  kit,
  referenceYear,
  compact = false,
  className,
}: {
  player: OriginCardPlayer;
  kit?: OriginCardKit;
  referenceYear: number;
  /** Squad grid: smaller type, no full-name line, fewer label rows. */
  compact?: boolean;
  className?: string;
}) {
  const t = useTranslations("origin");
  const tPos = useTranslations("positions");
  const tFoot = useTranslations("foot");
  const format = useFormatter();
  const name = player.displayName || player.fullName;
  const stats = player.stats;
  const perMatch = stats && stats.matches > 0 ? stats.goals / stats.matches : 0;

  const rows: [string, string][] = [
    [t("origin"), player.origin || DEFAULT_ORIGIN],
  ];
  if (player.birthYear && !compact) {
    rows.push([t("vintage"), `${player.birthYear} (${t("age", { age: referenceYear - player.birthYear })})`]);
  }
  if (player.position || player.foot) {
    rows.push([
      t("position"),
      [player.position && tPos(player.position), player.foot && tFoot(player.foot)].filter(Boolean).join(" · "),
    ]);
  }

  return (
    <article
      className={cn(
        "relative overflow-hidden rounded-xl border-2 border-espresso bg-card bg-burlap text-card-foreground shadow-[4px_4px_0_0_var(--color-espresso)] dark:border-crema dark:shadow-[4px_4px_0_0_var(--color-crema)]",
        className,
      )}
    >
      <ThoCamBand height={compact ? 8 : 12} />
      <div className={cn("space-y-3", compact ? "p-3" : "p-4")}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="flex items-baseline gap-2">
              <span className="label-caps text-ink-soft">{t("lot")}</span>
              <span className={cn("font-numeric font-extrabold leading-none text-bazan", compact ? "text-3xl" : "text-4xl")}>
                #{player.number ?? "–"}
              </span>
            </p>
            <h3
              className={cn(
                "mt-2 break-words font-display font-extrabold uppercase leading-tight",
                compact ? "text-xl" : "text-2xl",
              )}
            >
              {name}
            </h3>
            {!compact && player.displayName && player.displayName !== player.fullName && (
              <p className="text-sm text-ink-soft">{player.fullName}</p>
            )}
          </div>
          {player.avatarUrl ? (
            <Image
              src={player.avatarUrl}
              alt=""
              width={80}
              height={80}
              sizes="80px"
              className={cn("shrink-0 -rotate-3 rounded-lg border-2 border-espresso object-cover dark:border-crema", compact ? "size-16" : "size-20")}
            />
          ) : (
            <KitShirt
              {...kit}
              number={player.number}
              className={cn("shrink-0 -rotate-3 drop-shadow-sm", compact ? "w-16" : "w-20")}
            />
          )}
        </div>

        <dl className="divide-y divide-dashed divide-border text-sm">
          {rows.map(([label, value]) => (
            <div key={label} className="grid grid-cols-[6.5rem_1fr] gap-2 py-1.5">
              <dt className="label-caps self-center text-ink-soft">{label}</dt>
              <dd className="font-medium">{value}</dd>
            </div>
          ))}
        </dl>

        {stats && (
          <div>
            <div className="flex items-center gap-2 text-ink-soft" aria-hidden="true">
              <span className="h-px flex-1 bg-current opacity-40" />
              <span className="label-caps">{t("flavor")}</span>
              <span className="h-px flex-1 bg-current opacity-40" />
            </div>
            <p className="sr-only">{t("flavor")}</p>
            <ul className={cn("mt-2 flex flex-wrap gap-x-3 gap-y-1 font-numeric font-semibold", compact ? "text-base" : "text-lg")}>
              <li>{t("matches", { count: stats.matches })}</li>
              <li className="text-bazan">{t("goals", { count: stats.goals })}</li>
              {!compact && <li>{t("perMatch", { value: format.number(perMatch, { maximumFractionDigits: 2 }) })}</li>}
              <li>{t("attendance", { value: stats.attendancePct })}</li>
            </ul>
          </div>
        )}
      </div>
    </article>
  );
}
