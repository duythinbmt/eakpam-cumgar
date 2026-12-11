import { LogOut } from "lucide-react";
import { useTranslations } from "next-intl";
import { signOut } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function SignOutButton({ compact = false, className }: { compact?: boolean; className?: string }) {
  const t = useTranslations("auth");
  return (
    <form action={signOut} className={className}>
      <Button type="submit" variant="outline" size={compact ? "icon" : "default"} className={cn(compact && "shrink-0")}>
        <LogOut aria-hidden="true" />
        <span className={cn(compact && "sr-only")}>{t("signOut")}</span>
      </Button>
    </form>
  );
}
