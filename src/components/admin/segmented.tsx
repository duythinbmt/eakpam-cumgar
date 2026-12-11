"use client";

import { cn } from "@/lib/utils";

/** Radio group drawn as big pill buttons (44px+), for one-handed use. */
export function Segmented<T extends string | number>({
  name,
  label,
  options,
  value,
  onChange,
  hideLegend = false,
  className,
}: {
  name: string;
  label: string;
  options: { value: T; label: React.ReactNode }[];
  value: T;
  onChange: (v: T) => void;
  hideLegend?: boolean;
  className?: string;
}) {
  return (
    <fieldset className={cn("space-y-1.5", className)}>
      <legend className={cn("text-sm font-semibold", hideLegend && "sr-only")}>{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <label
            key={String(o.value)}
            className={cn(
              "inline-flex h-11 cursor-pointer select-none items-center rounded-full border-2 px-4 text-sm font-semibold has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
              value === o.value
                ? "border-espresso bg-espresso text-cream dark:border-cream dark:bg-cream dark:text-espresso"
                : "border-input bg-card",
            )}
          >
            <input
              type="radio"
              name={name}
              value={String(o.value)}
              checked={value === o.value}
              onChange={() => onChange(o.value)}
              className="sr-only"
            />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
