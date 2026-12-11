import { FORMATIONS } from "@/lib/formations";
import type { KitColors, LineupView } from "@/lib/lineup-view";
import { cn } from "@/lib/utils";
import { Pitch, spotClass, spotStyle } from "./pitch";

/** Tiny pitch for lists: a kit-coloured dot per filled spot, a ring per empty one. */
export function BoardThumb({ lineup, kit, className }: { lineup: LineupView; kit: KitColors; className?: string }) {
  const shirt = lineup.kit ?? kit;
  return (
    <Pitch orientation="portrait" className={cn("w-20 shrink-0 rounded-lg border-2 shadow-none", className)}>
      {FORMATIONS[lineup.formation].slots.map((s) => {
        const filled = !!lineup.slots[s.key];
        return (
          <span
            key={s.key}
            aria-hidden="true"
            className={cn(spotClass("portrait"), "size-2.5 rounded-full border", filled ? "border-espresso" : "border-cream/70")}
            style={{ ...spotStyle(s.x, s.y), background: filled ? shirt.primary : "transparent" }}
          />
        );
      })}
    </Pitch>
  );
}
