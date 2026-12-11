"use client";

import { Coffee, Sun } from "lucide-react";
import { useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";

/**
 * Light <-> Espresso. Icons and labels switch with CSS (dark: variant), so the
 * server render never needs to know the theme (no hydration mismatch).
 */
export function ThemeToggle({ className }: { className?: string }) {
  const t = useTranslations("theme");
  const { resolvedTheme, setTheme } = useTheme();

  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      className={className}
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
    >
      <Coffee className="dark:hidden" aria-hidden="true" />
      <Sun className="hidden dark:block" aria-hidden="true" />
      <span className="sr-only dark:hidden">{t("toEspresso")}</span>
      <span className="sr-only hidden dark:inline">{t("toLight")}</span>
    </Button>
  );
}
