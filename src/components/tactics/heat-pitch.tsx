import { useTranslations } from "next-intl";
import { slotHeat } from "@/lib/formations";
import { cn } from "@/lib/utils";
import { Pitch, spotClass, spotStyle } from "./pitch";

/**
 * "Tactical footprint": a mini pitch where the spots a player has played
 * most glow brightest (dã quỳ yellow), with the top spots listed beside it.
 */
export function HeatPitch({ positions, className }: { positions: { slot_key: string; count: number }[]; className?: string }) {
  const t = useTranslations("tactics");
  const tp = useTranslations("profile");
  const heat = slotHeat(positions);

  return (
    <div className={cn("grid items-center gap-4 sm:grid-cols-[12rem_1fr]", className)}>
      <Pitch orientation="portrait" className="mx-auto max-w-48 shadow-none" label={tp("tacticsTitle")}>
        <ul>
          {heat.map((h) => (
            <li key={h.key} className={spotClass("portrait")} style={spotStyle(h.x, h.y)}>
              <span
                className="flex items-center justify-center rounded-full border-2 border-espresso/60 bg-daquy font-numeric text-[0.65rem] font-bold text-espresso"
                style={{
                  width: `${1.6 + h.share * 1.6}rem`,
                  height: `${1.6 + h.share * 1.6}rem`,
                  opacity: 0.45 + h.share * 0.55,
                  boxShadow: `0 0 ${Math.round(6 + h.share * 18)}px rgb(245 193 77 / ${0.35 + h.share * 0.5})`,
                }}
                title={`${t(`slots.${h.key}` as "slots.GK")} · ${tp("positionCount", { count: h.count })}`}
              >
                {h.key}
              </span>
            </li>
          ))}
        </ul>
      </Pitch>
      <ol className="space-y-2">
        {heat.slice(0, 4).map((h, i) => (
          <li key={h.key} className="flex items-center gap-3">
            <span className="w-5 font-numeric text-lg font-bold text-ink-soft">{i + 1}</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{t(`slots.${h.key}` as "slots.GK")}</span>
              <span className="mt-1 block h-2 overflow-hidden rounded-full bg-muted">
                <span className="block h-full rounded-full bg-daquy" style={{ width: `${Math.round(h.share * 100)}%` }} />
              </span>
            </span>
            <span className="font-numeric text-sm text-ink-soft">{tp("positionCount", { count: h.count })}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
