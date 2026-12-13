"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { DoorOpen, ImageUp, Trash2, TriangleAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRef, useTransition } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { deletePlayer, markPlayerLeft, savePlayer, setPlayerAvatar } from "@/actions/admin/players";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { Field, fieldA11y } from "@/components/admin/field";
import { useErrorText } from "@/components/admin/use-error-text";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { DEFAULT_ORIGIN } from "@/lib/player-origin";
import { FEET, PLAYER_STATUSES, POSITIONS, type PlayerInput, type PlayerValues, playerSchema } from "@/lib/schemas/player";
import { compressAndUpload } from "@/lib/upload";
import type { ManagedPlayer } from "./players-manager";

export function PlayerForm({
  teamSlug,
  teamId,
  player,
  players,
  today,
  onDone,
}: {
  teamSlug: string;
  teamId: string;
  player: ManagedPlayer | null;
  players: ManagedPlayer[];
  today: string;
  onDone: () => void;
}) {
  const t = useTranslations("players");
  const tc = useTranslations("common");
  const tPos = useTranslations("positions");
  const tFoot = useTranslations("foot");
  const errorText = useErrorText();
  const [pending, startTransition] = useTransition();
  const fileInput = useRef<HTMLInputElement>(null);

  const form = useForm<PlayerInput, unknown, PlayerValues>({
    resolver: zodResolver(playerSchema),
    mode: "onBlur",
    defaultValues: player
      ? {
          fullName: player.full_name,
          displayName: player.display_name ?? "",
          jerseyNumber: player.jersey_number?.toString() ?? "",
          birthYear: player.birth_year?.toString() ?? "",
          origin: player.origin ?? "",
          position: player.position ?? "",
          foot: player.preferred_foot ?? "",
          status: player.status,
          joinedOn: player.joined_on,
        }
      : { fullName: "", displayName: "", jerseyNumber: "", birthYear: "", origin: "", position: "", foot: "", status: "active", joinedOn: today },
  });
  const err = (k: keyof PlayerInput) => errorText(form.formState.errors[k]?.message);

  // Live warning: the number is already worn by someone who has not left.
  const [jersey, status] = useWatch({ control: form.control, name: ["jerseyNumber", "status"] });
  const clash =
    status !== "left" && /^\d+$/.test(jersey.trim())
      ? players.find((p) => p.id !== player?.id && p.status !== "left" && p.jersey_number === Number(jersey))
      : undefined;

  const onSubmit = form.handleSubmit(() =>
    startTransition(async () => {
      const result = await savePlayer(teamSlug, player?.id ?? null, form.getValues());
      if (result.ok) {
        toast.success(player ? t("saved") : t("created"));
        onDone();
      } else {
        for (const [f, m] of Object.entries(result.fieldErrors ?? {})) form.setError(f as keyof PlayerInput, { message: m });
        if (result.error === "jerseyTaken") form.setError("jerseyNumber", { message: "jerseyTaken" });
        toast.error(errorText(result.error));
      }
    }),
  );

  function uploadAvatar(file: File) {
    if (!player) return;
    startTransition(async () => {
      try {
        const path = await compressAndUpload(file, `${teamId}/players`);
        const result = await setPlayerAvatar(teamSlug, player.id, path);
        if (result.ok) toast.success(t("avatarSaved"));
        else toast.error(errorText(result.error));
      } catch (e) {
        toast.error(errorText(e instanceof Error ? e.message : "uploadFailed"));
      }
    });
  }

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-4 px-4 pb-8">
      {player && (
        <div className="flex items-center gap-3">
          {player.avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- Supabase Storage thumbnail
            <img src={player.avatarUrl} alt="" className="size-16 rounded-2xl object-cover" />
          ) : (
            <div className="flex size-16 items-center justify-center rounded-2xl bg-muted font-numeric text-2xl font-bold">
              {player.jersey_number ?? "–"}
            </div>
          )}
          <input
            ref={fileInput}
            type="file"
            accept="image/png,image/webp,image/jpeg"
            className="sr-only"
            tabIndex={-1}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) uploadAvatar(file);
              e.target.value = "";
            }}
          />
          <Button type="button" variant="outline" onClick={() => fileInput.current?.click()} disabled={pending}>
            <ImageUp aria-hidden="true" />
            {player.avatarUrl ? t("changeAvatar") : t("addAvatar")}
          </Button>
        </div>
      )}

      <Field id="p-full" label={t("fullName")} error={err("fullName")}>
        <Input {...fieldA11y("p-full", err("fullName"))} {...form.register("fullName")} autoComplete="off" />
      </Field>
      <Field id="p-display" label={t("displayName")} hint={t("displayNameHint")} error={err("displayName")}>
        <Input {...fieldA11y("p-display", err("displayName"))} {...form.register("displayName")} autoComplete="off" />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field id="p-number" label={t("jerseyNumber")} error={err("jerseyNumber")}>
          <Input {...fieldA11y("p-number", err("jerseyNumber"))} {...form.register("jerseyNumber")} inputMode="numeric" className="font-numeric text-lg" />
        </Field>
        <Field id="p-birth" label={t("birthYear")} error={err("birthYear")}>
          <Input {...fieldA11y("p-birth", err("birthYear"))} {...form.register("birthYear")} inputMode="numeric" className="font-numeric text-lg" />
        </Field>
      </div>
      <Field id="p-origin" label={t("origin")} hint={t("originHint", { fallback: DEFAULT_ORIGIN })} error={err("origin")}>
        <Input {...fieldA11y("p-origin", err("origin"))} {...form.register("origin")} placeholder={DEFAULT_ORIGIN} autoComplete="off" />
      </Field>
      {clash && (
        <p role="status" className="flex items-start gap-2 rounded-xl border-2 border-daquy bg-daquy/15 p-3 text-sm font-medium">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {t("jerseyClash", { number: jersey.trim(), name: clash.display_name || clash.full_name })}
        </p>
      )}
      <div className="grid grid-cols-2 gap-3">
        <Field id="p-pos" label={t("position")}>
          <NativeSelect {...fieldA11y("p-pos")} {...form.register("position")}>
            <option value="">—</option>
            {POSITIONS.map((p) => (
              <option key={p} value={p}>
                {tPos(p)}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field id="p-foot" label={t("foot")}>
          <NativeSelect {...fieldA11y("p-foot")} {...form.register("foot")}>
            <option value="">—</option>
            {FEET.map((f) => (
              <option key={f} value={f}>
                {tFoot(f)}
              </option>
            ))}
          </NativeSelect>
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field id="p-status" label={t("statusLabel")}>
          <NativeSelect {...fieldA11y("p-status")} {...form.register("status")}>
            {PLAYER_STATUSES.map((s) => (
              <option key={s} value={s}>
                {t(`status.${s}`)}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field id="p-joined" label={t("joinedOn")} error={err("joinedOn")}>
          <Input {...fieldA11y("p-joined", err("joinedOn"))} type="date" {...form.register("joinedOn")} />
        </Field>
      </div>

      <Button type="submit" size="lg" disabled={pending}>
        {pending ? tc("saving") : tc("save")}
      </Button>

      {player && (
        <div className="mt-2 grid gap-2 border-t-2 border-dashed border-border pt-4">
          {player.status !== "left" && (
            <ConfirmDialog
              trigger={
                <Button type="button" variant="outline">
                  <DoorOpen aria-hidden="true" />
                  {t("markLeft")}
                </Button>
              }
              title={t("markLeftTitle")}
              description={t("markLeftBody", { name: player.display_name || player.full_name })}
              confirmLabel={t("markLeft")}
              onConfirm={async () => {
                const result = await markPlayerLeft(teamSlug, player.id);
                if (result.ok) {
                  toast.success(t("markedLeft"));
                  onDone();
                } else toast.error(errorText(result.error));
              }}
            />
          )}
          {player.matchCount === 0 ? (
            <ConfirmDialog
              trigger={
                <Button type="button" variant="destructive">
                  <Trash2 aria-hidden="true" />
                  {t("delete")}
                </Button>
              }
              title={t("deleteTitle")}
              description={t("deleteBody", { name: player.display_name || player.full_name })}
              confirmLabel={tc("delete")}
              onConfirm={async () => {
                const result = await deletePlayer(teamSlug, player.id);
                if (result.ok) {
                  toast.success(t("deleted"));
                  onDone();
                } else toast.error(errorText(result.error));
              }}
            />
          ) : (
            <p className="text-sm text-ink-soft">{t("cannotDelete", { count: player.matchCount })}</p>
          )}
        </div>
      )}
    </form>
  );
}
