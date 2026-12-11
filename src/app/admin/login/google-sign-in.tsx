"use client";

import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { safeNextPath } from "@/lib/redirect";
import { createClient } from "@/lib/supabase/client";

export function GoogleSignIn() {
  const t = useTranslations("auth");
  const searchParams = useSearchParams();
  const next = safeNextPath(searchParams.get("next"));
  const authError = searchParams.get("error");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleClick() {
    setPending(true);
    setError(null);
    const supabase = createClient();
    const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo },
    });
    if (error) {
      setError(error.message);
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <Button size="lg" onClick={handleClick} disabled={pending}>
        {pending ? t("redirecting") : t("signInGoogle")}
      </Button>
      {(error || authError) && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error ?? t("signInFailed")}
        </p>
      )}
    </div>
  );
}
