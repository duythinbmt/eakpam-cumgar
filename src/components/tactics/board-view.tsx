import { useTranslations } from "next-intl";
import { KitShirt } from "@/components/brand/kit-shirt";
import { FORMATIONS } from "@/lib/formations";
import type { KitColors, LineupView } from "@/lib/lineup-view";
import { cn } from "@/lib/utils";
import { Pitch, type PitchOrientation, SpotFace, spotClass, spotStyle } from "./pitch";

/** Read-only board: public tactics pages and the match report. */
export function BoardView({
  lineup,
  kit,
  orientation = "responsive",
  dense = false,
  showBench = true,
  className,
}: {
  lineup: LineupView;
  kit: KitColors;
  orientation?: PitchOrientation;
  dense?: boolean;
  showBench?: boolean;
  className?: string;
}) {
  const t = useTranslations("tactics");
  const shirt = lineup.kit ?? kit;
  const formation = FORMATIONS[lineup.formation];

  return (
    <div className={cn("space-y-3", className)}>
      <Pitch orientation={orientation} label={t("formationLabel", { n: lineup.fieldType, formation: lineup.formation })}>
        <ul>
          {formation.slots.map((s) => {
            const spot = lineup.slots[s.key];
            const label = t(`slots.${s.labelKey}` as "slots.GK");
            return (
              <li
                key={s.key}
                className={spotClass(orientation)}
                style={spotStyle(s.x, s.y)}
                aria-label={spot ? t("slotWith", { slot: label, name: spotName(spot, t("noName")) }) : t("emptySlot", { slot: label })}
              >
                <SpotFace
                  kit={shirt}
                  number={spot?.number ?? null}
                  name={spot?.name ?? null}
                  slotLabel={s.key}
                  empty={!spot}
                  dense={dense || lineup.fieldType === 11}
                />
              </li>
            );
          })}
        </ul>
      </Pitch>
      {showBench && lineup.bench.length > 0 && (
        <div className="space-y-1.5">
          <h3 className="label-caps text-ink-soft">{t("bench")}</h3>
          <ul className="flex flex-wrap gap-2">
            {lineup.bench.map((b, i) => (
              <li key={i} className="flex items-center gap-1.5 rounded-full border-2 border-border bg-card py-1 pr-3 pl-1 text-sm font-semibold">
                <KitShirt {...shirt} number={b.number ?? undefined} className="w-7" />
                <span>{spotName(b, t("noName"))}</span>
                {b.isGuest && <span className="label-caps text-ink-soft">{t("guest")}</span>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function spotName(s: { name: string | null; number: number | null }, fallback: string) {
  return s.name ?? (s.number !== null ? `#${s.number}` : fallback);
}
