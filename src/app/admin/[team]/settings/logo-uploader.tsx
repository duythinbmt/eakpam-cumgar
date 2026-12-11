"use client";

import { ImageUp, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRef, useTransition } from "react";
import { toast } from "sonner";
import { setTeamLogo } from "@/actions/admin/team";
import { useErrorText } from "@/components/admin/use-error-text";
import { TeamCrest } from "@/components/layout/team-crest";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { compressAndUpload } from "@/lib/upload";

export function LogoUploader({
  teamSlug,
  teamId,
  teamName,
  logoUrl,
  primary,
  secondary,
}: {
  teamSlug: string;
  teamId: string;
  teamName: string;
  logoUrl: string | null;
  primary: string | null;
  secondary: string | null;
}) {
  const t = useTranslations("settings");
  const errorText = useErrorText();
  const input = useRef<HTMLInputElement>(null);
  const [pending, startTransition] = useTransition();

  function upload(file: File) {
    startTransition(async () => {
      try {
        const path = await compressAndUpload(file, `${teamId}/logo`);
        const result = await setTeamLogo(teamSlug, path);
        if (result.ok) toast.success(t("logoSaved"));
        else toast.error(errorText(result.error));
      } catch (err) {
        toast.error(errorText(err instanceof Error ? err.message : "uploadFailed"));
      }
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("logoTitle")}</CardTitle>
        <CardDescription>{t("logoHint")}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap items-center gap-4">
        <div className="flex size-24 items-center justify-center rounded-2xl bg-muted bg-burlap p-2">
          <TeamCrest name={teamName} logoUrl={logoUrl} primary={primary} secondary={secondary} className="size-20 h-20" />
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            ref={input}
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
          <Button type="button" onClick={() => input.current?.click()} disabled={pending}>
            <ImageUp aria-hidden="true" />
            {pending ? t("uploading") : logoUrl ? t("changeLogo") : t("uploadLogo")}
          </Button>
          {logoUrl && (
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              onClick={() =>
                startTransition(async () => {
                  const result = await setTeamLogo(teamSlug, null);
                  if (result.ok) toast.success(t("logoRemoved"));
                  else toast.error(errorText(result.error));
                })
              }
            >
              <Trash2 aria-hidden="true" />
              {t("removeLogo")}
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
