"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Save } from "lucide-react";
import { useTranslations } from "next-intl";
import { useTransition } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { updateTeamSettings } from "@/actions/admin/team";
import { Field, fieldA11y } from "@/components/admin/field";
import { useErrorText } from "@/components/admin/use-error-text";
import { KitShirt } from "@/components/brand/kit-shirt";
import { TeamCrest } from "@/components/layout/team-crest";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { BANKS } from "@/lib/banks";
import { FIELD_TYPES, ROUNDING_STEPS, type TeamSettings, type TeamSettingsInput, teamSettingsSchema } from "@/lib/schemas/team";
import { cn } from "@/lib/utils";

function ColorField({ id, label, value, onChange, error }: { id: string; label: string; value: string; onChange: (v: string) => void; error?: string }) {
  return (
    <Field id={id} label={label} error={error}>
      <div className="flex items-center gap-2">
        <input
          type="color"
          aria-label={label}
          value={/^#[0-9a-fA-F]{6}$/.test(value) ? value : "#000000"}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          className="size-11 shrink-0 cursor-pointer rounded-xl border-2 border-input bg-card p-1"
        />
        <Input {...fieldA11y(id, error)} value={value} onChange={(e) => onChange(e.target.value)} maxLength={7} className="font-numeric uppercase" />
      </div>
    </Field>
  );
}

/** Segmented radio group with big touch targets. */
function Segmented<T extends string>({ name, label, options, value, onChange }: { name: string; label: string; options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <fieldset className="space-y-1.5">
      <legend className="text-sm font-semibold">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <label
            key={o.value}
            className={cn(
              "inline-flex h-11 cursor-pointer items-center rounded-full border-2 px-4 text-sm font-semibold has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
              value === o.value ? "border-espresso bg-espresso text-cream dark:border-cream dark:bg-cream dark:text-espresso" : "border-input bg-card",
            )}
          >
            <input type="radio" name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} className="sr-only" />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function TeamSettingsForm({
  teamSlug,
  defaults,
  kits,
}: {
  teamSlug: string;
  defaults: TeamSettingsInput;
  kits: { id: string; name: string }[];
}) {
  const t = useTranslations("settings");
  const errorText = useErrorText();
  const [pending, startTransition] = useTransition();
  const form = useForm<TeamSettingsInput, unknown, TeamSettings>({
    resolver: zodResolver(teamSettingsSchema),
    defaultValues: defaults,
    mode: "onBlur",
  });
  const { register, handleSubmit, setValue, setError, control, formState } = form;
  const e = (k: keyof TeamSettingsInput) => errorText(formState.errors[k]?.message);
  const [primary, secondary, name, fieldType, rounding] = useWatch({
    control,
    name: ["primaryColor", "secondaryColor", "name", "defaultFieldType", "roundingStep"],
  });

  const onSubmit = handleSubmit(() => {
    const raw = form.getValues(); // send the raw strings; the server validates again
    startTransition(async () => {
      const result = await updateTeamSettings(teamSlug, raw);
      if (result.ok) {
        toast.success(t("saved"));
        form.reset(raw);
      } else {
        for (const [field, msg] of Object.entries(result.fieldErrors ?? {})) {
          setError(field as keyof TeamSettingsInput, { message: msg });
        }
        toast.error(errorText(result.error));
      }
    });
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{t("infoTitle")}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Field id="name" label={t("name")} error={e("name")} className="sm:col-span-2">
            <Input {...fieldA11y("name", e("name"))} {...register("name")} autoComplete="off" />
          </Field>
          <Field id="shortName" label={t("shortName")} error={e("shortName")}>
            <Input {...fieldA11y("shortName", e("shortName"))} {...register("shortName")} />
          </Field>
          <Field id="foundedYear" label={t("foundedYear")} error={e("foundedYear")}>
            <Input {...fieldA11y("foundedYear", e("foundedYear"))} {...register("foundedYear")} inputMode="numeric" />
          </Field>
          <Field id="motto" label={t("motto")} error={e("motto")} className="sm:col-span-2">
            <Input {...fieldA11y("motto", e("motto"))} {...register("motto")} />
          </Field>
          <Field id="homeCity" label={t("homeCity")} error={e("homeCity")} className="sm:col-span-2">
            <Input {...fieldA11y("homeCity", e("homeCity"))} {...register("homeCity")} />
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("colorsTitle")}</CardTitle>
          <CardDescription>{t("colorsHint")}</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-[1fr_auto]">
          <div className="grid gap-4">
            <ColorField id="primaryColor" label={t("primaryColor")} value={primary} error={e("primaryColor")} onChange={(v) => setValue("primaryColor", v, { shouldDirty: true, shouldValidate: true })} />
            <ColorField id="secondaryColor" label={t("secondaryColor")} value={secondary} error={e("secondaryColor")} onChange={(v) => setValue("secondaryColor", v, { shouldDirty: true, shouldValidate: true })} />
          </div>
          <div className="flex items-center justify-center gap-4 rounded-2xl bg-muted p-4" aria-label={t("preview")}>
            <TeamCrest name={name || "FC"} primary={primary} secondary={secondary} className="h-16" />
            <KitShirt primary={primary} secondary={secondary} numberColor={secondary} pattern="sash" number={10} className="w-24" />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("bankTitle")}</CardTitle>
          <CardDescription>{t("bankHint")}</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Field id="bankBin" label={t("bank")} error={e("bankBin")} className="sm:col-span-2">
            <NativeSelect {...fieldA11y("bankBin", e("bankBin"))} {...register("bankBin")}>
              <option value="">{t("bankNone")}</option>
              {BANKS.map((b) => (
                <option key={b.bin} value={b.bin}>
                  {b.name} ({b.code})
                </option>
              ))}
            </NativeSelect>
          </Field>
          <Field id="bankAccountNo" label={t("accountNo")} error={e("bankAccountNo")}>
            <Input {...fieldA11y("bankAccountNo", e("bankAccountNo"))} {...register("bankAccountNo")} inputMode="numeric" autoComplete="off" />
          </Field>
          <Field id="bankAccountName" label={t("accountName")} hint={t("accountNameHint")} error={e("bankAccountName")}>
            <Input {...fieldA11y("bankAccountName", e("bankAccountName"))} {...register("bankAccountName")} className="uppercase" autoComplete="off" />
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("defaultsTitle")}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-5">
          <Segmented
            name="defaultFieldType"
            label={t("fieldType")}
            value={fieldType}
            onChange={(v) => setValue("defaultFieldType", v, { shouldDirty: true })}
            options={FIELD_TYPES.map((v) => ({ value: v, label: t("fieldN", { n: v }) }))}
          />
          <Field id="defaultKitId" label={t("defaultKit")} hint={kits.length === 0 ? t("noKits") : undefined}>
            <NativeSelect {...fieldA11y("defaultKitId")} {...register("defaultKitId")} disabled={kits.length === 0}>
              <option value="">{t("noDefaultKit")}</option>
              {kits.map((k) => (
                <option key={k.id} value={k.id}>
                  {k.name}
                </option>
              ))}
            </NativeSelect>
          </Field>
          <Segmented
            name="roundingStep"
            label={t("rounding")}
            value={rounding}
            onChange={(v) => setValue("roundingStep", v, { shouldDirty: true })}
            options={ROUNDING_STEPS.map((v) => ({ value: v, label: v === "1" ? t("roundingNone") : t("roundingTo", { amount: Number(v).toLocaleString("vi-VN") }) }))}
          />
        </CardContent>
      </Card>

      <div className="sticky bottom-3 z-10 flex justify-end">
        <Button type="submit" size="lg" disabled={pending || !formState.isDirty} className="shadow-lg">
          <Save aria-hidden="true" />
          {pending ? t("saving") : t("save")}
        </Button>
      </div>
    </form>
  );
}
