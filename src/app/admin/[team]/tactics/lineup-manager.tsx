"use client";

import { Copy, Eye, Link2, Link2Off, Pencil, Star, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { attachLineup, deleteLineup, detachLineup, duplicateLineup } from "@/actions/admin/lineups";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { useErrorText } from "@/components/admin/use-error-text";
import { startNavigationLoader } from "@/components/layout/navigation-loader";
import { EmptyState } from "@/components/states/empty-state";
import { BoardThumb } from "@/components/tactics/board-thumb";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { NativeSelect } from "@/components/ui/native-select";
import type { ActionResult } from "@/lib/action-result";
import type { KitColors, LineupView } from "@/lib/lineup-view";

type MatchOption = { id: string; playedAt: string; label: string };

export function LineupManager({
  teamSlug,
  lineups,
  matches,
  teamKit,
}: {
  teamSlug: string;
  lineups: LineupView[];
  matches: MatchOption[];
  teamKit: KitColors;
}) {
  const t = useTranslations("tactics");
  const tc = useTranslations("common");
  const format = useFormatter();
  const errorText = useErrorText();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [attaching, setAttaching] = useState<LineupView | null>(null);
  const [matchId, setMatchId] = useState("");

  const day = (iso: string) => format.dateTime(new Date(iso), { day: "2-digit", month: "2-digit", year: "numeric" });

  function run<T>(action: () => Promise<ActionResult<T>>, success: string, after?: (data: T) => void) {
    startTransition(async () => {
      const result = await action();
      if (!result.ok) {
        toast.error(errorText(result.error));
        return;
      }
      toast.success(success);
      after?.(result.data);
    });
  }

  const templates = lineups.filter((l) => l.isTemplate);
  const others = lineups.filter((l) => !l.isTemplate);

  if (lineups.length === 0) return <EmptyState message={t("empty")} />;

  const card = (l: LineupView) => (
    <li key={l.id} className="flex gap-3 rounded-2xl border-2 border-border bg-card p-3">
      <BoardThumb lineup={l} kit={teamKit} />
      <div className="min-w-0 flex-1 space-y-2">
        <div>
          <p className="truncate font-display text-lg font-extrabold">{l.name}</p>
          <p className="text-sm text-ink-soft">
            {t("formationLabel", { n: l.fieldType, formation: l.formation })} · {t("playersCount", { count: l.count })}
          </p>
          <p className="text-sm">
            {l.isTemplate ? (
              <span className="label-caps inline-flex items-center gap-1 text-daquy-foreground">
                <Star className="size-3.5 fill-daquy text-daquy" aria-hidden="true" />
                {t("template")}
              </span>
            ) : l.match ? (
              <span className="font-semibold">{t("attachedTo", { label: l.match.label, date: day(l.match.playedAt) })}</span>
            ) : (
              <span className="text-ink-soft">{t("notAttached")}</span>
            )}
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label={t("actionsFor", { name: l.name })}>
          <Link href={`/admin/${teamSlug}/tactics/${l.id}`} className={buttonVariants({ size: "sm" })}>
            <Pencil aria-hidden="true" />
            {t("edit")}
          </Link>
          <Button
            size="sm"
            variant="outline"
            disabled={pending}
            onClick={() =>
              run(() => duplicateLineup(teamSlug, l.id, t("copyName", { name: l.name }), l.isTemplate), t("duplicated"), (d) => {
                startNavigationLoader();
                router.push(`/admin/${teamSlug}/tactics/${d.id}`);
              },
              )
            }
          >
            <Copy aria-hidden="true" />
            {t("duplicate")}
          </Button>
          {!l.isTemplate && (
            <Button size="sm" variant="outline" disabled={pending} onClick={() => run(() => duplicateLineup(teamSlug, l.id, l.name, true), t("templateSaved"))}>
              <Star aria-hidden="true" />
              {t("saveAsTemplate")}
            </Button>
          )}
          <Button
            size="sm"
            variant="outline"
            disabled={pending || matches.length === 0}
            onClick={() => {
              setMatchId(l.match?.id ?? "");
              setAttaching(l);
            }}
          >
            <Link2 aria-hidden="true" />
            {t("attach")}
          </Button>
          {l.match && (
            <Button size="sm" variant="outline" disabled={pending} onClick={() => run(() => detachLineup(teamSlug, l.id), t("detached"))}>
              <Link2Off aria-hidden="true" />
              {t("detach")}
            </Button>
          )}
          <Link href={`/${teamSlug}/tactics/${l.id}`} className={buttonVariants({ size: "sm", variant: "ghost" })}>
            <Eye aria-hidden="true" />
            {t("view")}
          </Link>
          <ConfirmDialog
            trigger={
              <Button size="icon-sm" variant="ghost" aria-label={t("delete")} disabled={pending}>
                <Trash2 />
              </Button>
            }
            title={t("deleteTitle")}
            description={t("deleteBody", { name: l.name })}
            confirmLabel={tc("delete")}
            onConfirm={async () => {
              const result = await deleteLineup(teamSlug, l.id);
              if (!result.ok) {
                toast.error(errorText(result.error));
                return false;
              }
              toast.success(t("deleted"));
            }}
          />
        </div>
      </div>
    </li>
  );

  return (
    <div className="space-y-6">
      {others.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-xl font-extrabold">{t("lineups")}</h2>
          <ul className="grid gap-3">{others.map(card)}</ul>
        </section>
      )}
      {templates.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-xl font-extrabold">{t("templates")}</h2>
          <ul className="grid gap-3">{templates.map(card)}</ul>
        </section>
      )}

      <Dialog open={attaching !== null} onOpenChange={(open) => !open && setAttaching(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("attachTitle")}</DialogTitle>
            <DialogDescription>{t("attachHint")}</DialogDescription>
          </DialogHeader>
          <label htmlFor="attach-match" className="text-sm font-semibold">
            {t("attachSelect")}
          </label>
          <NativeSelect id="attach-match" value={matchId} onChange={(e) => setMatchId(e.target.value)}>
            <option value="">—</option>
            {matches.map((m) => (
              <option key={m.id} value={m.id}>
                {day(m.playedAt)} · {m.label}
              </option>
            ))}
          </NativeSelect>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAttaching(null)} disabled={pending}>
              {tc("cancel")}
            </Button>
            <Button
              disabled={pending || !matchId || !attaching}
              onClick={() => {
                const l = attaching!;
                const m = matches.find((x) => x.id === matchId);
                run(
                  () => attachLineup(teamSlug, l.id, matchId, m ? `${l.name} · ${m.label}` : l.name),
                  t("attached"),
                  () => setAttaching(null),
                );
              }}
            >
              <Link2 aria-hidden="true" />
              {t("attach")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
