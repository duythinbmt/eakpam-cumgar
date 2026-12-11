"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Crown, ShieldCheck, Trash2, UserPlus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useTransition } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { addAdmin, changeAdminRole, removeAdmin } from "@/actions/admin/admins";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { Field, fieldA11y } from "@/components/admin/field";
import { useErrorText } from "@/components/admin/use-error-text";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { type AdminInput, adminSchema } from "@/lib/schemas/admin";

type Admin = { email: string; role: "owner" | "admin" };

export function AdminManager({
  teamSlug,
  admins,
  canManage,
  currentEmail,
}: {
  teamSlug: string;
  admins: Admin[];
  canManage: boolean;
  currentEmail: string;
}) {
  const t = useTranslations("admins");
  const errorText = useErrorText();
  const [pending, startTransition] = useTransition();
  const owners = admins.filter((a) => a.role === "owner").length;
  const form = useForm<AdminInput>({ resolver: zodResolver(adminSchema), defaultValues: { email: "", role: "admin" } });

  const report = (result: { ok: boolean; error?: string }, success: string) => {
    if (result.ok) toast.success(success);
    else toast.error(errorText(result.error));
    return result.ok;
  };

  const onAdd = form.handleSubmit((values) =>
    startTransition(async () => {
      const result = await addAdmin(teamSlug, values);
      if (report(result, t("added", { email: values.email.trim().toLowerCase() }))) form.reset();
    }),
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("title")}</CardTitle>
        <CardDescription>{canManage ? t("hintOwner") : t("hintAdmin")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <ul className="divide-y-2 divide-dashed divide-border rounded-xl border-2 border-border">
          {admins.map((a) => {
            const lastOwner = a.role === "owner" && owners <= 1;
            return (
              <li key={a.email} className="flex flex-wrap items-center gap-3 p-3">
                {a.role === "owner" ? (
                  <Crown className="size-5 shrink-0 text-daquy" aria-hidden="true" />
                ) : (
                  <ShieldCheck className="size-5 shrink-0 text-ray" aria-hidden="true" />
                )}
                <div className="min-w-0 flex-1 basis-[calc(100%-2.75rem)] sm:basis-0">
                  <p className="break-all font-semibold">
                    {a.email}
                    {a.email === currentEmail && <span className="ml-2 text-xs font-medium text-ink-soft">({t("you")})</span>}
                  </p>
                  {!canManage && <p className="text-sm text-ink-soft">{t(`role.${a.role}`)}</p>}
                </div>
                {canManage && (
                  <div className="ml-8 flex items-center gap-2 sm:ml-0">
                    <NativeSelect
                      aria-label={t("roleFor", { email: a.email })}
                      value={a.role}
                      disabled={pending || lastOwner}
                      className="w-32"
                      onChange={(e) =>
                        startTransition(async () => {
                          report(await changeAdminRole(teamSlug, { email: a.email, role: e.target.value }), t("roleChanged"));
                        })
                      }
                    >
                      <option value="owner">{t("role.owner")}</option>
                      <option value="admin">{t("role.admin")}</option>
                    </NativeSelect>
                    <ConfirmDialog
                      trigger={
                        <Button variant="outline" size="icon" disabled={pending || lastOwner} aria-label={t("removeLabel", { email: a.email })}>
                          <Trash2 />
                        </Button>
                      }
                      title={t("removeTitle")}
                      description={t("removeBody", { email: a.email })}
                      confirmLabel={t("remove")}
                      onConfirm={async () => report(await removeAdmin(teamSlug, a.email), t("removed"))}
                    />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        {canManage && owners <= 1 && <p className="text-sm text-ink-soft">{t("lastOwnerHint")}</p>}

        {canManage && (
          <form onSubmit={onAdd} noValidate className="grid gap-3 rounded-xl bg-muted p-3 sm:grid-cols-[1fr_8rem_auto] sm:items-end">
            <Field id="new-admin-email" label={t("email")} error={errorText(form.formState.errors.email?.message)}>
              <Input
                {...fieldA11y("new-admin-email", errorText(form.formState.errors.email?.message))}
                {...form.register("email")}
                type="email"
                inputMode="email"
                autoComplete="off"
                placeholder="ten@gmail.com"
              />
            </Field>
            <Field id="new-admin-role" label={t("roleLabel")}>
              <NativeSelect {...fieldA11y("new-admin-role")} {...form.register("role")}>
                <option value="admin">{t("role.admin")}</option>
                <option value="owner">{t("role.owner")}</option>
              </NativeSelect>
            </Field>
            <Button type="submit" disabled={pending}>
              <UserPlus aria-hidden="true" />
              {t("add")}
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
