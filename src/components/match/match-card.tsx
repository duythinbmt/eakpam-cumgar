import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { type MatchResult, matchResult } from "@/lib/match-result";
import { cn } from "@/lib/utils";

const RESULT_STYLE: Record<MatchResult, string> = {
  W: "bg-ray text-ray-foreground",
  D: "bg-daquy text-daquy-foreground",
  L: "bg-bazan text-bazan-foreground",
};

export type MatchCardData = {
  id: string;
  played_at: string;
  type: string;
  opponent_name: string | null;
  side_a_name: string | null;
  side_b_name: string | null;
  field_type: number;
  goals_for: number;
  goals_against: number;
  attendance: number;
};

/** One match in the Match Center: date, opponent, score with W/D/L colour. */
export function MatchCard({ match, teamSlug }: { match: MatchCardData; teamSlug: string }) {
  const t = useTranslations("matches");
  const format = useFormatter();
  const result = matchResult(match.type, match.goals_for, match.goals_against);
  const internal = match.type === "internal";
  const date = new Date(match.played_at);

  return (
    <Link
      href={`/${teamSlug}/matches/${match.id}`}
      className="group flex items-stretch overflow-hidden rounded-2xl border-2 border-border bg-card transition-colors hover:border-espresso focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none dark:hover:border-crema"
    >
      <div className="flex w-16 shrink-0 flex-col items-center justify-center border-r-2 border-dashed border-border bg-muted py-3">
        <span className="font-numeric text-3xl leading-none font-extrabold">{format.dateTime(date, { day: "2-digit" })}</span>
        <span className="label-caps text-ink-soft">{format.dateTime(date, { weekday: "short" })}</span>
      </div>
      <div className="min-w-0 flex-1 px-3 py-3">
        <p className="truncate font-display text-lg font-bold">
          {internal ? `${match.side_a_name ?? t("sideA")} – ${match.side_b_name ?? t("sideB")}` : (match.opponent_name ?? "—")}
        </p>
        <p className="line-clamp-2 text-sm text-ink-soft">
          {t(`types.${match.type as "friendly"}`)} · {t("fieldN", { n: match.field_type })} · {t("people", { count: match.attendance })}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-2 pr-3">
        <span className="font-numeric text-3xl font-extrabold tabular-nums">
          {match.goals_for}–{match.goals_against}
        </span>
        {result ? (
          <span className={cn("flex size-8 items-center justify-center rounded-full font-numeric text-lg font-bold", RESULT_STYLE[result])}>
            <span aria-hidden="true">{t(`resultShort.${result}`)}</span>
            <span className="sr-only">{t(`result.${result}`)}</span>
          </span>
        ) : (
          <span className="flex size-8 items-center justify-center rounded-full bg-muted text-xs font-bold text-ink-soft" title={t("types.internal")}>
            {t("internalShort")}
          </span>
        )}
      </div>
    </Link>
  );
}
