"use client";

import { FileSpreadsheet, Search, UserPlus } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { KitShirt } from "@/components/brand/kit-shirt";
import { EmptyState } from "@/components/states/empty-state";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import type { AdminPlayer } from "@/lib/admin-data";
import type { PlayerStatus } from "@/lib/schemas/player";
import { cn } from "@/lib/utils";
import { PlayerForm } from "./player-form";

export type ManagedPlayer = AdminPlayer & { avatarUrl: string | null };
type Filter = "all" | PlayerStatus;

const strip = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase();

export function PlayersManager({
  teamSlug,
  teamId,
  players,
  today,
  kit,
}: {
  teamSlug: string;
  teamId: string;
  players: ManagedPlayer[];
  today: string;
  kit: { primary: string; secondary: string };
}) {
  const t = useTranslations("players");
  const tPos = useTranslations("positions");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("active");
  const [editing, setEditing] = useState<ManagedPlayer | "new" | null>(null);

  const counts = useMemo(() => {
    const c: Record<Filter, number> = { all: players.length, active: 0, paused: 0, left: 0 };
    for (const p of players) c[p.status]++;
    return c;
  }, [players]);

  const visible = useMemo(() => {
    const q = strip(query.trim());
    return players.filter((p) => {
      if (filter !== "all" && p.status !== filter) return false;
      if (!q) return true;
      return (
        strip(p.full_name).includes(q) ||
        strip(p.display_name ?? "").includes(q) ||
        String(p.jersey_number ?? "") === q
      );
    });
  }, [players, query, filter]);

  // Keep the open sheet in sync after the server refreshes the list.
  const current = editing && editing !== "new" ? (players.find((p) => p.id === editing.id) ?? null) : editing;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <Button size="lg" onClick={() => setEditing("new")}>
          <UserPlus aria-hidden="true" />
          {t("add")}
        </Button>
        <Link href={`/admin/${teamSlug}/players/import`} className={buttonVariants({ variant: "outline", size: "lg" })}>
          <FileSpreadsheet aria-hidden="true" />
          {t("import")}
        </Link>
      </div>

      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-ink-soft" aria-hidden="true" />
        <Input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("searchPlaceholder")}
          aria-label={t("search")}
          className="pl-11"
        />
      </div>

      <div role="group" aria-label={t("filterLabel")} className="flex gap-2 overflow-x-auto pb-1">
        {(["active", "paused", "left", "all"] as const).map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={filter === f}
            onClick={() => setFilter(f)}
            className={cn(
              "inline-flex h-11 shrink-0 items-center gap-2 rounded-full border-2 px-4 text-sm font-semibold",
              filter === f ? "border-espresso bg-espresso text-cream dark:border-cream dark:bg-cream dark:text-espresso" : "border-border bg-card",
            )}
          >
            {t(`filter.${f}`)}
            <span className="font-numeric opacity-70">{counts[f]}</span>
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <EmptyState message={players.length === 0 ? t("empty") : t("noResults")} />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {visible.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => setEditing(p)}
                className={cn(
                  "flex w-full items-center gap-3 rounded-2xl border-2 border-border bg-card p-3 text-left transition-colors hover:border-espresso focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none dark:hover:border-crema",
                  p.status === "left" && "opacity-60",
                )}
              >
                {p.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element -- small Supabase Storage thumbnail
                  <img src={p.avatarUrl} alt="" className="size-14 shrink-0 rounded-xl object-cover" />
                ) : (
                  <KitShirt primary={kit.primary} secondary={kit.secondary} numberColor={kit.secondary} number={p.jersey_number} className="w-14 shrink-0" />
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-display text-lg font-bold">
                    {p.jersey_number !== null && <span className="mr-1.5 font-numeric text-bazan">#{p.jersey_number}</span>}
                    {p.display_name || p.full_name}
                  </span>
                  <span className="block truncate text-sm text-ink-soft">
                    {[p.display_name ? p.full_name : null, p.position && tPos(p.position)].filter(Boolean).join(" · ") || "—"}
                  </span>
                </span>
                <span className="label-caps shrink-0 rounded-full bg-muted px-2.5 py-1">{t(`status.${p.status}`)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <Sheet open={current !== null} onOpenChange={(o) => !o && setEditing(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
          <SheetHeader>
            <SheetTitle>{current === "new" ? t("add") : t("edit")}</SheetTitle>
          </SheetHeader>
          {current !== null && (
            <PlayerForm
              key={current === "new" ? "new" : current.id}
              teamSlug={teamSlug}
              teamId={teamId}
              player={current === "new" ? null : current}
              players={players}
              today={today}
              onDone={() => setEditing(null)}
            />
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
