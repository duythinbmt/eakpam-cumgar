"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarPlus, Pencil, Trash2 } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { toast } from "sonner";
import { deleteSeason, saveSeason } from "@/actions/admin/seasons";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { Field, fieldA11y } from "@/components/admin/field";
import { useErrorText } from "@/components/admin/use-error-text";
import { EmptyState } from "@/components/states/empty-state";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { type SeasonInput, seasonSchema } from "@/lib/schemas/season";

type Season = { id: string; name: string; starts_on: string; ends_on: string | null };

export function SeasonsManager({ teamSlug, seasons, today }: { teamSlug: string; seasons: Season[]; today: string }) {
  const t = useTranslations("seasons");
  const tc = useTranslations("common");
  const format = useFormatter();
  const errorText = useErrorText();
  const [editing, setEditing] = useState<Season | "new" | null>(null);
  const [pending, startTransition] = useTransition();
  const form = useForm<SeasonInput, unknown, z.output<typeof seasonSchema>>({ resolver: zodResolver(seasonSchema) });
  const err = (k: keyof SeasonInput) => errorText(form.formState.errors[k]?.message);

  function open(season: Season | "new") {
    form.reset(
      season === "new"
        ? { name: t("defaultName", { year: today.slice(0, 4) }), startsOn: `${today.slice(0, 4)}-01-01`, endsOn: "" }
        : { name: season.name, startsOn: season.starts_on, endsOn: season.ends_on ?? "" },
    );
    setEditing(season);
  }

  const onSubmit = form.handleSubmit(() =>
    startTransition(async () => {
      const id = editing && editing !== "new" ? editing.id : null;
      const result = await saveSeason(teamSlug, id, form.getValues());
      if (result.ok) {
        toast.success(t("saved"));
        setEditing(null);
      } else {
        for (const [f, m] of Object.entries(result.fieldErrors ?? {})) form.setError(f as keyof SeasonInput, { message: m });
        toast.error(errorText(result.error));
      }
    }),
  );

  const dateText = (d: string) => format.dateTime(new Date(`${d}T00:00:00`), { dateStyle: "medium" });

  return (
    <div className="space-y-4">
      <Button onClick={() => open("new")} size="lg">
        <CalendarPlus aria-hidden="true" />
        {t("add")}
      </Button>

      {seasons.length === 0 ? (
        <EmptyState pose="sleeping" message={t("empty")} />
      ) : (
        <ul className="grid gap-3">
          {seasons.map((s) => (
            <li key={s.id} className="flex items-center gap-3 rounded-2xl border-2 border-border bg-card p-4">
              <div className="min-w-0 flex-1">
                <p className="font-display text-lg font-bold">{s.name}</p>
                <p className="font-numeric text-ink-soft">
                  {dateText(s.starts_on)} – {s.ends_on ? dateText(s.ends_on) : t("ongoing")}
                </p>
              </div>
              <Button variant="outline" size="icon" onClick={() => open(s)} aria-label={t("editLabel", { name: s.name })}>
                <Pencil />
              </Button>
              <ConfirmDialog
                trigger={
                  <Button variant="outline" size="icon" aria-label={t("deleteLabel", { name: s.name })}>
                    <Trash2 />
                  </Button>
                }
                title={t("deleteTitle")}
                description={t("deleteBody", { name: s.name })}
                confirmLabel={tc("delete")}
                onConfirm={async () => {
                  const result = await deleteSeason(teamSlug, s.id);
                  if (result.ok) toast.success(t("deleted"));
                  else toast.error(errorText(result.error));
                }}
              />
            </li>
          ))}
        </ul>
      )}

      <Dialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent>
          <form onSubmit={onSubmit} noValidate className="grid gap-4">
            <DialogHeader>
              <DialogTitle>{editing === "new" ? t("add") : t("edit")}</DialogTitle>
            </DialogHeader>
            <Field id="season-name" label={t("name")} error={err("name")}>
              <Input {...fieldA11y("season-name", err("name"))} {...form.register("name")} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field id="season-start" label={t("startsOn")} error={err("startsOn")}>
                <Input {...fieldA11y("season-start", err("startsOn"))} type="date" {...form.register("startsOn")} />
              </Field>
              <Field id="season-end" label={t("endsOn")} hint={t("endsOnHint")} error={err("endsOn")}>
                <Input {...fieldA11y("season-end", err("endsOn"))} type="date" {...form.register("endsOn")} />
              </Field>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditing(null)}>
                {tc("cancel")}
              </Button>
              <Button type="submit" disabled={pending}>
                {pending ? tc("saving") : tc("save")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
