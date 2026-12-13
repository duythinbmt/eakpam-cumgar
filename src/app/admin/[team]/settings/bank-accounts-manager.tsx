"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Landmark, Pencil, Plus, Save, Star, Trash2, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { deleteBankAccount, saveBankAccount, setDefaultBankAccount } from "@/actions/admin/bank-accounts";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { Field, fieldA11y } from "@/components/admin/field";
import { useErrorText } from "@/components/admin/use-error-text";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import type { TeamBankAccount } from "@/lib/bank-accounts";
import { BANKS, bankByBin } from "@/lib/banks";
import { type BankAccountInput, type BankAccountValues, bankAccountSchema } from "@/lib/schemas/bank-account";

const EMPTY: BankAccountInput = { id: null, label: "", bin: "" as BankAccountInput["bin"], accountNo: "", accountName: "" };

/** Settings → receiving accounts: add, edit, delete, pick the default. */
export function BankAccountsManager({ teamSlug, accounts }: { teamSlug: string; accounts: TeamBankAccount[] }) {
  const t = useTranslations("bankAccounts");
  const errorText = useErrorText();
  const [pending, startTransition] = useTransition();
  const [editing, setEditing] = useState<string | null>(null); // account id, or null when adding
  const form = useForm<BankAccountInput, unknown, BankAccountValues>({ resolver: zodResolver(bankAccountSchema), defaultValues: EMPTY });
  const e = (k: keyof BankAccountInput) => errorText(form.formState.errors[k]?.message);

  const report = (result: { ok: boolean; error?: string }, success: string) => {
    if (result.ok) toast.success(success);
    else toast.error(errorText(result.error));
    return result.ok;
  };

  function startEdit(a: TeamBankAccount) {
    setEditing(a.id);
    form.reset({ id: a.id, label: a.label ?? "", bin: a.bin as BankAccountInput["bin"], accountNo: a.accountNo, accountName: a.accountName ?? "" });
  }

  function stopEdit() {
    setEditing(null);
    form.reset(EMPTY);
  }

  const onSubmit = form.handleSubmit(() => {
    const raw = form.getValues();
    startTransition(async () => {
      const result = await saveBankAccount(teamSlug, raw);
      if (!result.ok) {
        for (const [field, msg] of Object.entries(result.fieldErrors ?? {})) form.setError(field as keyof BankAccountInput, { message: msg });
      }
      if (report(result, raw.id ? t("updated") : t("added"))) stopEdit();
    });
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("title")}</CardTitle>
        <CardDescription>{t("hint")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {accounts.length === 0 ? (
          <p className="rounded-xl border-2 border-dashed border-border p-4 text-sm text-ink-soft">{t("empty")}</p>
        ) : (
          <ul className="divide-y-2 divide-dashed divide-border rounded-xl border-2 border-border">
            {accounts.map((a) => {
              const bank = bankByBin(a.bin);
              const lockedDefault = a.isDefault && accounts.length > 1;
              return (
                <li key={a.id} className="flex flex-wrap items-center gap-3 p-3">
                  <Landmark className="size-5 shrink-0 text-ink-soft" aria-hidden="true" />
                  <div className="min-w-0 flex-1 basis-[calc(100%-2.75rem)] sm:basis-0">
                    <p className="font-semibold">
                      {a.label || (bank ? bank.name : a.bin)}
                      {a.isDefault && (
                        <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-daquy px-2 py-0.5 text-xs font-bold text-espresso">
                          <Star className="size-3" aria-hidden="true" />
                          {t("default")}
                        </span>
                      )}
                    </p>
                    <p className="text-sm text-ink-soft">
                      {bank ? `${bank.name} (${bank.code})` : a.bin} · <span className="font-numeric font-bold text-foreground">{a.accountNo}</span>
                      {a.accountName ? ` · ${a.accountName}` : ""}
                    </p>
                  </div>
                  <div className="ml-8 flex items-center gap-2 sm:ml-0">
                    {!a.isDefault && (
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={pending}
                        onClick={() => startTransition(async () => void report(await setDefaultBankAccount(teamSlug, a.id), t("defaultSet")))}
                      >
                        <Star aria-hidden="true" />
                        {t("makeDefault")}
                      </Button>
                    )}
                    <Button variant="outline" size="icon" disabled={pending} onClick={() => startEdit(a)} aria-label={t("editLabel", { account: a.accountNo })}>
                      <Pencil />
                    </Button>
                    <ConfirmDialog
                      trigger={
                        <Button variant="outline" size="icon" disabled={pending || lockedDefault} aria-label={t("removeLabel", { account: a.accountNo })}>
                          <Trash2 />
                        </Button>
                      }
                      title={t("removeTitle")}
                      description={t("removeBody", { account: a.accountNo })}
                      confirmLabel={t("remove")}
                      onConfirm={async () => {
                        if (report(await deleteBankAccount(teamSlug, a.id), t("removed")) && editing === a.id) stopEdit();
                      }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {accounts.length > 1 && <p className="text-sm text-ink-soft">{t("defaultHint")}</p>}

        <form onSubmit={onSubmit} noValidate className="grid gap-3 rounded-xl bg-muted p-3 sm:grid-cols-2">
          <p className="font-semibold sm:col-span-2">{editing ? t("editTitle") : t("addTitle")}</p>
          <Field id="ba-label" label={t("label")} hint={t("labelHint")} error={e("label")} className="sm:col-span-2">
            <Input {...fieldA11y("ba-label", e("label"))} {...form.register("label")} placeholder={t("labelPlaceholder")} autoComplete="off" />
          </Field>
          <Field id="ba-bin" label={t("bank")} error={e("bin")} className="sm:col-span-2">
            <NativeSelect {...fieldA11y("ba-bin", e("bin"))} {...form.register("bin")}>
              <option value="">{t("bankNone")}</option>
              {BANKS.map((b) => (
                <option key={b.bin} value={b.bin}>
                  {b.name} ({b.code})
                </option>
              ))}
            </NativeSelect>
          </Field>
          <Field id="ba-no" label={t("accountNo")} error={e("accountNo")}>
            <Input {...fieldA11y("ba-no", e("accountNo"))} {...form.register("accountNo")} inputMode="numeric" autoComplete="off" />
          </Field>
          <Field id="ba-name" label={t("accountName")} hint={t("accountNameHint")} error={e("accountName")}>
            <Input {...fieldA11y("ba-name", e("accountName"))} {...form.register("accountName")} className="uppercase" autoComplete="off" />
          </Field>
          <div className="flex flex-wrap justify-end gap-2 sm:col-span-2">
            {editing && (
              <Button type="button" variant="outline" onClick={stopEdit} disabled={pending}>
                <X aria-hidden="true" />
                {t("cancel")}
              </Button>
            )}
            <Button type="submit" disabled={pending}>
              {editing ? <Save aria-hidden="true" /> : <Plus aria-hidden="true" />}
              {editing ? t("save") : t("add")}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
