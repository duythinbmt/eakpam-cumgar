"use client";

import { ImageUp, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { deleteKit, saveKit, setKitPhoto } from "@/actions/admin/kits";
import { ColorField } from "@/components/admin/color-field";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { Field, fieldA11y } from "@/components/admin/field";
import { Segmented } from "@/components/admin/segmented";
import { useErrorText } from "@/components/admin/use-error-text";
import { KitShirt, type KitPattern } from "@/components/brand/kit-shirt";
import { EmptyState } from "@/components/states/empty-state";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Switch } from "@/components/ui/switch";
import type { AdminKit } from "@/lib/admin-data";
import { KIT_KINDS, KIT_PATTERNS, type KitInput } from "@/lib/schemas/kit";
import { compressAndUpload } from "@/lib/upload";

type Kit = AdminKit & { imageUrl: string | null };

const blank = (order: number): KitInput => ({
  name: "",
  kind: "home",
  seasonLabel: String(new Date().getFullYear()),
  primaryColor: "#B5452A",
  secondaryColor: "#F4ECDF",
  numberColor: "#FFFDF7",
  pattern: "plain",
  description: "",
  sortOrder: order,
  isDefault: false,
});

export function KitsManager({
  teamSlug,
  teamId,
  teamLabel,
  defaultKitId,
  kits,
}: {
  teamSlug: string;
  teamId: string;
  teamLabel: string;
  defaultKitId: string | null;
  kits: Kit[];
}) {
  const t = useTranslations("kits");
  const tk = useTranslations("kit");
  const tc = useTranslations("common");
  const errorText = useErrorText();
  const [editing, setEditing] = useState<{ id: string | null; form: KitInput } | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, startTransition] = useTransition();
  const fileInput = useRef<HTMLInputElement>(null);

  const current = editing?.id ? kits.find((k) => k.id === editing.id) : undefined;
  const f = editing?.form;
  const set = (patch: Partial<KitInput>) => setEditing((e) => (e ? { ...e, form: { ...e.form, ...patch } } : e));
  const err = (k: keyof KitInput) => errorText(errors[k]);

  function open(kit: Kit | null) {
    setErrors({});
    setEditing(
      kit
        ? {
            id: kit.id,
            form: {
              name: kit.name,
              kind: kit.kind,
              seasonLabel: kit.season_label ?? "",
              primaryColor: kit.primary_color.toUpperCase(),
              secondaryColor: kit.secondary_color.toUpperCase(),
              numberColor: kit.number_color.toUpperCase(),
              pattern: kit.pattern,
              description: kit.description ?? "",
              sortOrder: kit.sort_order ?? 0,
              isDefault: kit.id === defaultKitId,
            },
          }
        : { id: null, form: { ...blank(kits.length), isDefault: kits.length === 0 } },
    );
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    startTransition(async () => {
      const result = await saveKit(teamSlug, editing.id, editing.form);
      if (!result.ok) {
        setErrors(result.fieldErrors ?? {});
        toast.error(errorText(result.error));
        return;
      }
      toast.success(t("saved"));
      // Stay open on a new kit so a photo can be added right away.
      if (editing.id) setEditing(null);
      else setEditing({ id: result.data.id, form: editing.form });
    });
  }

  function upload(file: File) {
    if (!editing?.id) return;
    const id = editing.id;
    startTransition(async () => {
      try {
        const path = await compressAndUpload(file, `${teamId}/kits`);
        const result = await setKitPhoto(teamSlug, id, path);
        if (result.ok) toast.success(t("photoSaved"));
        else toast.error(errorText(result.error));
      } catch (error) {
        toast.error(errorText(error instanceof Error ? error.message : "uploadFailed"));
      }
    });
  }

  return (
    <div className="space-y-4">
      <Button size="lg" onClick={() => open(null)}>
        <Plus aria-hidden="true" />
        {t("add")}
      </Button>

      {kits.length === 0 ? (
        <EmptyState message={t("empty")} />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {kits.map((k) => (
            <li key={k.id} className="flex items-center gap-3 rounded-2xl border-2 border-border bg-card p-3">
              <KitShirt
                primary={k.primary_color}
                secondary={k.secondary_color}
                numberColor={k.number_color}
                pattern={k.pattern as KitPattern}
                number={10}
                className="w-16 shrink-0"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate font-display text-lg font-extrabold">{k.name}</p>
                <p className="text-sm text-ink-soft">
                  {t(`kinds.${k.kind}`)}
                  {k.season_label ? ` · ${k.season_label}` : ""} · {tk(k.pattern)}
                </p>
                {k.id === defaultKitId && (
                  <span className="label-caps mt-1 inline-flex items-center gap-1">
                    <Star className="size-3.5 fill-daquy text-daquy" aria-hidden="true" />
                    {t("default")}
                  </span>
                )}
              </div>
              <Button size="icon" variant="outline" onClick={() => open(k)} aria-label={t("editLabel", { name: k.name })}>
                <Pencil />
              </Button>
              <ConfirmDialog
                trigger={
                  <Button size="icon" variant="ghost" aria-label={t("deleteLabel", { name: k.name })}>
                    <Trash2 />
                  </Button>
                }
                title={t("deleteTitle")}
                description={t("deleteBody", { name: k.name })}
                confirmLabel={tc("delete")}
                onConfirm={async () => {
                  const result = await deleteKit(teamSlug, k.id);
                  if (!result.ok) {
                    toast.error(errorText(result.error));
                    return false;
                  }
                  toast.success(t("deleted"));
                }}
              />
            </li>
          ))}
        </ul>
      )}

      <Dialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editing?.id ? t("edit") : t("add")}</DialogTitle>
          </DialogHeader>
          {f && (
            <form onSubmit={submit} className="grid gap-5 sm:grid-cols-[1fr_12rem]">
              <div className="grid gap-4">
                <Field id="kit-name" label={t("name")} error={err("name")}>
                  <Input {...fieldA11y("kit-name", err("name"))} value={f.name} maxLength={40} placeholder={t("namePlaceholder")} onChange={(e) => set({ name: e.target.value })} />
                </Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field id="kit-kind" label={t("kind")}>
                    <NativeSelect id="kit-kind" value={f.kind} onChange={(e) => set({ kind: e.target.value as KitInput["kind"] })}>
                      {KIT_KINDS.map((k) => (
                        <option key={k} value={k}>
                          {t(`kinds.${k}`)}
                        </option>
                      ))}
                    </NativeSelect>
                  </Field>
                  <Field id="kit-season" label={t("seasonLabel")} hint={t("seasonLabelHint")} error={err("seasonLabel")}>
                    <Input {...fieldA11y("kit-season", err("seasonLabel"))} value={f.seasonLabel} maxLength={20} onChange={(e) => set({ seasonLabel: e.target.value })} />
                  </Field>
                </div>
                <fieldset className="grid gap-3 sm:grid-cols-3">
                  <legend className="mb-1.5 text-sm font-semibold">{t("colors")}</legend>
                  <ColorField id="kit-primary" label={t("primary")} value={f.primaryColor} onChange={(v) => set({ primaryColor: v })} error={err("primaryColor")} />
                  <ColorField id="kit-secondary" label={t("secondary")} value={f.secondaryColor} onChange={(v) => set({ secondaryColor: v })} error={err("secondaryColor")} />
                  <ColorField id="kit-number" label={t("number")} value={f.numberColor} onChange={(v) => set({ numberColor: v })} error={err("numberColor")} />
                </fieldset>
                <Segmented
                  name="pattern"
                  label={t("pattern")}
                  value={f.pattern}
                  onChange={(v) => set({ pattern: v })}
                  options={KIT_PATTERNS.map((p) => ({ value: p, label: tk(p) }))}
                />
                <Field id="kit-description" label={t("description")} error={err("description")}>
                  <textarea
                    {...fieldA11y("kit-description", err("description"))}
                    rows={3}
                    maxLength={500}
                    value={f.description}
                    onChange={(e) => set({ description: e.target.value })}
                    className="w-full rounded-xl border-2 border-input bg-card p-3 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                  />
                </Field>
                <div className="grid grid-cols-2 items-end gap-3">
                  <Field id="kit-order" label={t("sortOrder")} hint={t("sortOrderHint")} error={err("sortOrder")}>
                    <Input
                      {...fieldA11y("kit-order", err("sortOrder"))}
                      inputMode="numeric"
                      value={String(f.sortOrder)}
                      onChange={(e) => set({ sortOrder: Number(e.target.value.replace(/\D/g, "").slice(0, 3) || 0) })}
                    />
                  </Field>
                  <label className="flex items-center gap-3 pb-7 text-sm font-semibold">
                    <Switch checked={f.isDefault} onCheckedChange={(v) => set({ isDefault: v })} />
                    {t("isDefault")}
                  </label>
                </div>
              </div>

              <aside className="space-y-3">
                <p className="label-caps text-ink-soft">{t("preview")}</p>
                <div className="flex justify-center rounded-2xl bg-muted bg-burlap p-4">
                  <KitShirt
                    primary={f.primaryColor}
                    secondary={f.secondaryColor}
                    numberColor={f.numberColor}
                    pattern={f.pattern}
                    number={10}
                    name={teamLabel}
                    className="w-36"
                  />
                </div>
                <p className="text-sm text-ink-soft">{t("isDefaultHint")}</p>
                <div className="space-y-2">
                  <p className="text-sm font-semibold">{t("photo")}</p>
                  {current?.imageUrl && (
                    // eslint-disable-next-line @next/next/no-img-element -- Supabase Storage asset
                    <img src={current.imageUrl} alt={t("photoAlt", { name: current.name })} className="w-full rounded-xl border-2 border-border object-cover" />
                  )}
                  {editing?.id ? (
                    <div className="flex flex-wrap gap-2">
                      <input
                        ref={fileInput}
                        type="file"
                        accept="image/png,image/webp,image/jpeg"
                        className="sr-only"
                        tabIndex={-1}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) upload(file);
                          e.target.value = "";
                        }}
                      />
                      <Button type="button" size="sm" variant="outline" disabled={pending} onClick={() => fileInput.current?.click()}>
                        <ImageUp aria-hidden="true" />
                        {pending ? t("uploading") : current?.imageUrl ? t("changePhoto") : t("uploadPhoto")}
                      </Button>
                      {current?.imageUrl && (
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          disabled={pending}
                          onClick={() =>
                            startTransition(async () => {
                              const result = await setKitPhoto(teamSlug, editing.id!, null);
                              if (result.ok) toast.success(t("photoRemoved"));
                              else toast.error(errorText(result.error));
                            })
                          }
                        >
                          <Trash2 aria-hidden="true" />
                          {t("removePhoto")}
                        </Button>
                      )}
                    </div>
                  ) : (
                    <p className="text-sm text-ink-soft">{t("photoAfterSave")}</p>
                  )}
                  <p className="text-xs text-ink-soft">{t("photoHint")}</p>
                </div>
              </aside>

              <DialogFooter className="sm:col-span-2">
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
