"use client";

import { Minus, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { CoffeeBean } from "@/components/brand/coffee-bean";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Goal counter: every goal is a coffee bean dropped into the row.
 * Controlled (value + onChange) or uncontrolled (defaultValue).
 */
export function BeanCounter({
  name,
  value,
  defaultValue = 0,
  onChange,
  max = 20,
  className,
}: {
  name: string;
  value?: number;
  defaultValue?: number;
  onChange?: (value: number) => void;
  max?: number;
  className?: string;
}) {
  const t = useTranslations("bean");
  const [inner, setInner] = useState(defaultValue);
  const count = value ?? inner;

  function set(next: number) {
    const clamped = Math.max(0, Math.min(max, next));
    if (value === undefined) setInner(clamped);
    onChange?.(clamped);
  }

  return (
    <div className={cn("flex items-center gap-3", className)}>
      <Button
        type="button"
        variant="outline"
        size="icon"
        onClick={() => set(count - 1)}
        disabled={count <= 0}
        aria-label={t("remove", { name })}
      >
        <Minus />
      </Button>

      <div className="flex min-h-11 min-w-0 flex-1 flex-col justify-center">
        <div className="flex flex-wrap items-center gap-0.5" aria-hidden="true">
          {Array.from({ length: count }, (_, i) => (
            <CoffeeBean key={i} className="size-5 animate-bean-drop" />
          ))}
        </div>
        <span className="text-xs font-medium text-muted-foreground" aria-live="polite">
          {t("goals", { count })}
        </span>
      </div>

      <span className="font-numeric text-3xl font-bold tabular-nums text-ink">{count}</span>

      <Button
        type="button"
        size="icon"
        onClick={() => set(count + 1)}
        disabled={count >= max}
        aria-label={t("add", { name })}
      >
        <Plus />
      </Button>
    </div>
  );
}
