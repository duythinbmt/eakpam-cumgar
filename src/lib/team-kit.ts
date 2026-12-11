import type { OriginCardKit } from "@/components/player/origin-card";

/** Until kits exist (Phase 7), draw shirts in the team colours. */
export function teamKit(primary: string | null, secondary: string | null): OriginCardKit {
  return {
    primary: primary ?? "#B5452A",
    secondary: secondary ?? "#F4ECDF",
    numberColor: secondary ?? "#FFFDF7",
    pattern: "plain",
  };
}
