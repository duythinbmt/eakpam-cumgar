"use client";

import { CheckCheck, Search, Undo2 } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { markPayments } from "@/actions/admin/payments";
import { Segmented } from "@/components/admin/segmented";
import { useErrorText } from "@/components/admin/use-error-text";
import { EmptyState } from "@/components/states/empty-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { AdminBillingRow } from "@/lib/admin-data";
import { formatVnd } from "@/lib/money";
import { cn } from "@/lib/utils";
import { DuesExport, type DuesExportMatch } from "./dues-export";

const strip = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase();

export function BillingManager({ teamSlug, rows }: { teamSlug: string; rows: AdminBillingRow[] }) {
  const t = useTranslations("adminBilling");
  const format = useFormatter();
  const errorText = useErrorText();
  const [filter, setFilter] = useState<"unpaid" | "paid" | "all">("unpaid");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [note, setNote] = useState("");
  const [pending, startTransition] = useTransition();

  const visible = useMemo(() => {
    const q = strip(query.trim());
    return rows.filter(
      (r) =>
        (filter === "all" || (filter === "paid" ? r.isPaid : !r.isPaid)) &&
        (!q || strip(r.name).includes(q) || strip(r.matchLabel).includes(q)),
    );
  }, [rows, filter, query]);
  const visibleIds = visible.map((r) => r.id);
  const chosen = visible.filter((r) => selected.has(r.id));
  const chosenTotal = chosen.reduce((s, r) => s + r.amount, 0);
  const unpaidTotal = rows.filter((r) => !r.isPaid).reduce((s, r) => s + r.amount, 0);
  // Matches for the dues image, newest first (rows are already sorted by date).
  const exportMatches = useMemo(() => {
    const byId = new Map<string, DuesExportMatch>();
    for (const r of rows) {
      const m = byId.get(r.matchId) ?? { id: r.matchId, label: r.matchLabel, playedAt: r.playedAt, unpaid: 0, version: "" };
      if (!r.isPaid && r.amount > 0) m.unpaid++;
      if (r.isPaid) m.version += r.id.slice(0, 4);
      byId.set(r.matchId, m);
    }
    return [...byId.values()];
  }, [rows]);

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function mark(ids: string[], paid: boolean) {
    startTransition(async () => {
      const result = await markPayments(teamSlug, { ids, paid, note });
      if (result.ok) {
        toast.success(paid ? t("markedPaid", { count: result.data.count }) : t("markedUnpaid", { count: result.data.count }));
        setSelected(new Set());
      } else {
        toast.error(errorText(result.error));
      }
    });
  }

  return (
    <div className="space-y-4 pb-28">
      <div className="rounded-2xl border-2 border-espresso bg-card p-4 dark:border-crema/50">
        <p className="label-caps text-ink-soft">{t("outstanding")}</p>
        <p className="font-numeric text-3xl font-extrabold text-bazan">{formatVnd(unpaidTotal)}</p>
      </div>

      <DuesExport teamSlug={teamSlug} matches={exportMatches} />

      <Segmented
        name="filter"
        label={t("filter")}
        hideLegend
        value={filter}
        onChange={(v) => {
          setFilter(v);
          setSelected(new Set());
        }}
        options={[
          { value: "unpaid", label: t("filterUnpaid") },
          { value: "paid", label: t("filterPaid") },
          { value: "all", label: t("filterAll") },
        ]}
      />
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-ink-soft" aria-hidden="true" />
        <Input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("search")} aria-label={t("search")} className="pl-11" />
      </div>

      {visible.length === 0 ? (
        <EmptyState pose={filter === "unpaid" ? "celebrating" : "sleeping"} message={filter === "unpaid" ? t("allSettled") : t("empty")} />
      ) : (
        <>
          <div className="flex items-center justify-between gap-2">
            <label className="flex h-11 items-center gap-3 text-sm font-semibold">
              <input
                type="checkbox"
                className="size-5 accent-[var(--bazan)]"
                checked={chosen.length > 0 && chosen.length === visible.length}
                ref={(el) => {
                  if (el) el.indeterminate = chosen.length > 0 && chosen.length < visible.length;
                }}
                onChange={(e) => setSelected(e.target.checked ? new Set(visibleIds) : new Set())}
              />
              {t("selectAll", { count: visible.length })}
            </label>
          </div>
          <ul className="divide-y-2 divide-dashed divide-border rounded-2xl border-2 border-border bg-card">
            {visible.map((r) => (
              <li key={r.id} className={cn("flex items-center gap-3 p-3", selected.has(r.id) && "bg-accent")}>
                <input
                  type="checkbox"
                  className="size-5 shrink-0 accent-[var(--bazan)]"
                  checked={selected.has(r.id)}
                  onChange={() => toggle(r.id)}
                  aria-label={t("selectRow", { name: r.name, match: r.matchLabel })}
                />
                <button type="button" onClick={() => toggle(r.id)} className="min-w-0 flex-1 text-left">
                  <span className="block truncate font-semibold">
                    {r.number !== null && <span className="mr-1 font-numeric text-ink-soft">#{r.number}</span>}
                    {r.name}
                    {r.isGuest && <span className="ml-1 text-xs text-ink-soft">({t("guest")})</span>}
                  </span>
                  <span className="block truncate text-xs text-ink-soft">
                    {format.dateTime(new Date(r.playedAt), { day: "2-digit", month: "2-digit", year: "numeric" })} · {r.matchLabel}
                    {r.note ? ` · ${r.note}` : ""}
                  </span>
                </button>
                <span className="font-numeric text-lg font-bold">{formatVnd(r.amount)}</span>
                <Button
                  type="button"
                  size="sm"
                  variant={r.isPaid ? "outline" : "ray"}
                  disabled={pending}
                  onClick={() => mark([r.id], !r.isPaid)}
                  aria-label={r.isPaid ? t("undoFor", { name: r.name }) : t("payFor", { name: r.name })}
                >
                  {r.isPaid ? <Undo2 aria-hidden="true" /> : <CheckCheck aria-hidden="true" />}
                  <span className="hidden sm:inline">{r.isPaid ? t("undo") : t("pay")}</span>
                </Button>
              </li>
            ))}
          </ul>
        </>
      )}

      {/* Bulk bar */}
      {chosen.length > 0 && (
        <div data-action-bar className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t-2 border-espresso bg-card/95 backdrop-blur dark:border-crema/40">
          <div className="mx-auto max-w-3xl space-y-2 px-3 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-numeric text-lg font-bold">{t("selected", { count: chosen.length, total: formatVnd(chosenTotal) })}</p>
              <div className="ml-auto flex gap-1.5">
                {[t("noteCash"), t("noteTransfer")].map((n) => (
                  <button
                    key={n}
                    type="button"
                    aria-pressed={note === n}
                    onClick={() => setNote(note === n ? "" : n)}
                    className={cn(
                      "h-9 rounded-full border-2 px-3 text-sm font-semibold",
                      note === n ? "border-espresso bg-espresso text-cream dark:border-cream dark:bg-cream dark:text-espresso" : "border-border",
                    )}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex gap-2">
              <Input value={note} onChange={(e) => setNote(e.target.value)} maxLength={40} placeholder={t("notePlaceholder")} aria-label={t("note")} />
              {filter === "paid" ? (
                <Button variant="outline" disabled={pending} onClick={() => mark(chosen.map((r) => r.id), false)} className="shrink-0">
                  <Undo2 aria-hidden="true" />
                  {t("bulkUnpaid")}
                </Button>
              ) : (
                <Button variant="ray" disabled={pending} onClick={() => mark(chosen.filter((r) => !r.isPaid).map((r) => r.id), true)} className="shrink-0">
                  <CheckCheck aria-hidden="true" />
                  {t("bulkPaid")}
                </Button>
              )}
            </div>
          </div>
        </div>
      )}
      <span className="sr-only" aria-live="polite">
        {chosen.length ? t("selected", { count: chosen.length, total: formatVnd(chosenTotal) }) : ""}
      </span>
    </div>
  );
}
