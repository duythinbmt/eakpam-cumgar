"use client";

import { RefreshCw } from "lucide-react";
import { useTranslations } from "next-intl";
import { useTransition } from "react";
import { toast } from "sonner";
import { refreshPublicPages } from "@/actions/admin/cache";
import { useErrorText } from "@/components/admin/use-error-text";
import { Button } from "@/components/ui/button";

export function RefreshPublicButton({ teamSlug }: { teamSlug: string }) {
  const t = useTranslations("admin");
  const errorText = useErrorText();
  const [pending, startTransition] = useTransition();
  return (
    <div className="space-y-1">
      <Button
        variant="outline"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const result = await refreshPublicPages(teamSlug);
            if (result.ok) toast.success(t("refreshed"));
            else toast.error(errorText(result.error));
          })
        }
      >
        <RefreshCw className={pending ? "animate-spin" : undefined} aria-hidden="true" />
        {t("refreshPublic")}
      </Button>
      <p className="text-xs text-ink-soft">{t("refreshHint")}</p>
    </div>
  );
}
