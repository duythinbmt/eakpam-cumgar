"use client";

import { Field, fieldA11y } from "@/components/admin/field";
import { Input } from "@/components/ui/input";

/** Colour picker + hex text input. */
export function ColorField({ id, label, value, onChange, error }: { id: string; label: string; value: string; onChange: (v: string) => void; error?: string }) {
  return (
    <Field id={id} label={label} error={error}>
      <div className="flex items-center gap-2">
        <input
          type="color"
          aria-label={label}
          value={/^#[0-9a-fA-F]{6}$/.test(value) ? value : "#000000"}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          className="size-11 shrink-0 cursor-pointer rounded-xl border-2 border-input bg-card p-1"
        />
        <Input {...fieldA11y(id, error)} value={value} onChange={(e) => onChange(e.target.value)} maxLength={7} className="font-numeric uppercase" />
      </div>
    </Field>
  );
}
