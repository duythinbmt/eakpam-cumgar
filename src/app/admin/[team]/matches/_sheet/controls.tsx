"use client";

import { Minus, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatVnd, parseMoney } from "@/lib/money";
import { cn } from "@/lib/utils";

/** Big +/- score control. */
export function ScoreStepper({
  label,
  value,
  onChange,
  max = 99,
  className,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  max?: number;
  className?: string;
}) {
  const t = useTranslations("matchSheet");
  return (
    <div className={cn("flex flex-col items-center gap-1", className)}>
      <span className="max-w-full truncate text-center text-sm font-semibold">{label}</span>
      <output aria-live="polite" aria-label={label} className="font-numeric text-6xl leading-none font-extrabold tabular-nums">
        {value}
      </output>
      <div className="mt-1 flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="icon"
          disabled={value <= 0}
          onClick={() => onChange(Math.max(0, value - 1))}
          aria-label={t("minusFor", { label })}
        >
          <Minus />
        </Button>
        <Button
          type="button"
          size="icon"
          disabled={value >= max}
          onClick={() => onChange(Math.min(max, value + 1))}
          aria-label={t("plusFor", { label })}
        >
          <Plus />
        </Button>
      </div>
    </div>
  );
}

/**
 * Money field: type "450", "450k", "1tr2"… and it becomes VND on blur.
 * Shows the formatted amount when not focused.
 */
export function MoneyInput({
  id,
  value,
  onChange,
  label,
  className,
  autoFocus,
  onDone,
}: {
  id: string;
  value: number | null;
  onChange: (v: number) => void;
  label: string;
  className?: string;
  autoFocus?: boolean;
  onDone?: () => void;
}) {
  const t = useTranslations("matchSheet");
  const [draft, setDraft] = useState<string | null>(null);
  const invalid = draft !== null && draft.trim() !== "" && parseMoney(draft) === null;

  function commit() {
    if (draft === null) return;
    const parsed = parseMoney(draft);
    if (draft.trim() === "") onChange(0);
    else if (parsed !== null) onChange(parsed);
    setDraft(null);
    onDone?.();
  }

  return (
    <div className={className}>
      <Input
        id={id}
        aria-label={label}
        aria-invalid={invalid || undefined}
        autoComplete="off"
        autoFocus={autoFocus}
        enterKeyHint="done"
        value={draft ?? (value === null ? "" : formatVnd(value))}
        placeholder={t("moneyPlaceholder")}
        onFocus={() => setDraft(value ? String(value) : "")}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            (e.target as HTMLInputElement).blur();
          }
          if (e.key === "Escape") {
            setDraft(null);
            onDone?.();
          }
        }}
        className="font-numeric text-lg font-semibold"
      />
      {draft !== null && (
        <p className={cn("mt-1 text-sm", invalid ? "font-medium text-destructive" : "text-ink-soft")}>
          {invalid ? t("moneyInvalid") : draft.trim() ? `= ${formatVnd(parseMoney(draft) ?? 0)}` : t("moneyHint")}
        </p>
      )}
    </div>
  );
}

export function Block({
  id,
  index,
  title,
  done,
  children,
  aside,
}: {
  id: string;
  index: number;
  title: string;
  done: boolean;
  children: React.ReactNode;
  aside?: React.ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-40 rounded-2xl border-2 border-border bg-card p-4">
      <div className="mb-4 flex items-center gap-3">
        <span
          className={cn(
            "flex size-8 shrink-0 items-center justify-center rounded-full font-numeric text-lg font-bold",
            done ? "bg-ray text-ray-foreground" : "bg-muted text-ink-soft",
          )}
          aria-hidden="true"
        >
          {index}
        </span>
        <h2 id={`${id}-title`} className="flex-1 font-display text-xl font-extrabold">
          {title}
        </h2>
        {aside}
      </div>
      {children}
    </section>
  );
}
