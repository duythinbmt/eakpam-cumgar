"use client";

import { Pencil, Pin, PinOff, Plus, Trash2 } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { deleteAnnouncement, saveAnnouncement, setAnnouncementPinned } from "@/actions/admin/announcements";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { Field, fieldA11y } from "@/components/admin/field";
import { useErrorText } from "@/components/admin/use-error-text";
import { EmptyState } from "@/components/states/empty-state";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import type { AdminAnnouncement } from "@/lib/admin-data";
import type { AnnouncementInput } from "@/lib/schemas/announcement";
import { cn } from "@/lib/utils";

const QUICK = ["schedule", "venue", "fund"] as const;

export function AnnouncementsManager({ teamSlug, items }: { teamSlug: string; items: AdminAnnouncement[] }) {
  const t = useTranslations("announcements");
  const tc = useTranslations("common");
  const format = useFormatter();
  const errorText = useErrorText();
  const [editing, setEditing] = useState<{ id: string | null; form: AnnouncementInput } | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, startTransition] = useTransition();

  const f = editing?.form;
  const set = (patch: Partial<AnnouncementInput>) => setEditing((e) => (e ? { ...e, form: { ...e.form, ...patch } } : e));
  const err = (k: keyof AnnouncementInput) => errorText(errors[k]);

  function open(item: AdminAnnouncement | null, quick?: (typeof QUICK)[number]) {
    setErrors({});
    setEditing(
      item
        ? { id: item.id, form: { title: item.title, body: item.body ?? "", isPinned: item.is_pinned } }
        : {
            id: null,
            form: quick
              ? { title: t(`templates.${quick}.title`), body: t(`templates.${quick}.body`), isPinned: true }
              : { title: "", body: "", isPinned: true },
          },
    );
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    startTransition(async () => {
      const result = await saveAnnouncement(teamSlug, editing.id, editing.form);
      if (!result.ok) {
        setErrors(result.fieldErrors ?? {});
        toast.error(errorText(result.error));
        return;
      }
      toast.success(t("saved"));
      setEditing(null);
    });
  }

  function togglePin(item: AdminAnnouncement) {
    startTransition(async () => {
      const result = await setAnnouncementPinned(teamSlug, item.id, !item.is_pinned);
      if (result.ok) toast.success(item.is_pinned ? t("unpinnedDone") : t("pinnedDone"));
      else toast.error(errorText(result.error));
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button size="lg" onClick={() => open(null)}>
          <Plus aria-hidden="true" />
          {t("add")}
        </Button>
        <span className="label-caps ml-2 text-ink-soft">{t("quick")}</span>
        {QUICK.map((q) => (
          <Button key={q} size="sm" variant="outline" onClick={() => open(null, q)}>
            {t(`templates.${q}.title`)}
          </Button>
        ))}
      </div>

      {items.length === 0 ? (
        <EmptyState pose="sleeping" message={t("empty")} />
      ) : (
        <ul className="grid gap-3">
          {items.map((a) => (
            <li key={a.id} className={cn("space-y-2 rounded-2xl border-2 bg-card p-4", a.is_pinned ? "border-daquy" : "border-border")}>
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <p className="font-display text-lg font-bold break-words">{a.title}</p>
                  <p className="text-xs text-ink-soft">
                    {a.created_at && t("postedAt", { date: format.dateTime(new Date(a.created_at), { dateStyle: "medium" }) })}
                    {a.is_pinned && <span className="label-caps ml-2 text-bazan">{t("pinnedBadge")}</span>}
                  </p>
                </div>
                <Button size="icon" variant="outline" disabled={pending} onClick={() => togglePin(a)} aria-label={a.is_pinned ? t("unpin") : t("pin")} aria-pressed={a.is_pinned}>
                  {a.is_pinned ? <PinOff /> : <Pin />}
                </Button>
                <Button size="icon" variant="outline" onClick={() => open(a)} aria-label={t("editLabel", { title: a.title })}>
                  <Pencil />
                </Button>
                <ConfirmDialog
                  trigger={
                    <Button size="icon" variant="ghost" aria-label={t("deleteLabel", { title: a.title })}>
                      <Trash2 />
                    </Button>
                  }
                  title={t("deleteTitle")}
                  description={t("deleteBody", { title: a.title })}
                  confirmLabel={tc("delete")}
                  onConfirm={async () => {
                    const result = await deleteAnnouncement(teamSlug, a.id);
                    if (!result.ok) {
                      toast.error(errorText(result.error));
                      return false;
                    }
                    toast.success(t("deleted"));
                  }}
                />
              </div>
              {a.body && <p className="whitespace-pre-line text-ink-soft">{a.body}</p>}
            </li>
          ))}
        </ul>
      )}

      <Dialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing?.id ? t("edit") : t("add")}</DialogTitle>
          </DialogHeader>
          {f && (
            <form onSubmit={submit} className="grid gap-4">
              <Field id="ann-title" label={t("titleLabel")} error={err("title")}>
                <Input {...fieldA11y("ann-title", err("title"))} value={f.title} maxLength={120} placeholder={t("titlePlaceholder")} onChange={(e) => set({ title: e.target.value })} />
              </Field>
              <Field id="ann-body" label={t("body")} error={err("body")}>
                <textarea
                  {...fieldA11y("ann-body", err("body"))}
                  rows={6}
                  maxLength={2000}
                  value={f.body}
                  onChange={(e) => set({ body: e.target.value })}
                  className="w-full rounded-xl border-2 border-input bg-card p-3 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                />
              </Field>
              <label className="flex items-center gap-3 text-sm font-semibold">
                <Switch checked={f.isPinned} onCheckedChange={(v) => set({ isPinned: v })} />
                {t("pinned")}
              </label>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setEditing(null)} disabled={pending}>
                  {tc("cancel")}
                </Button>
                <Button type="submit" disabled={pending}>
                  {pending ? tc("saving") : tc("save")}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
