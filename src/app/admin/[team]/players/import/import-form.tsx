"use client";

import { ArrowLeft, Upload } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { importPlayers } from "@/actions/admin/players";
import { useErrorText } from "@/components/admin/use-error-text";
import { startNavigationLoader } from "@/components/layout/navigation-loader";
import { Button, buttonVariants } from "@/components/ui/button";
import { parsePlayerRows } from "@/lib/import-players";
import { MAX_IMPORT_ROWS } from "@/lib/schemas/player";
import { cn } from "@/lib/utils";

const COLUMNS = ["fullName", "displayName", "jerseyNumber", "birthYear", "position", "foot", "joinedOn", "origin"] as const;

export function ImportForm({ teamSlug, today, takenNumbers }: { teamSlug: string; today: string; takenNumbers: number[] }) {
  const t = useTranslations("import");
  const tp = useTranslations("players");
  const tPos = useTranslations("positions");
  const tFoot = useTranslations("foot");
  const errorText = useErrorText();
  const router = useRouter();
  const [text, setText] = useState("");
  const [pending, startTransition] = useTransition();

  const rows = useMemo(
    () => parsePlayerRows(text, { today, takenNumbers: new Set(takenNumbers) }),
    [text, today, takenNumbers],
  );
  const errorCount = rows.filter((r) => r.errors.length > 0).length;
  const tooMany = rows.length > MAX_IMPORT_ROWS;
  const canSave = rows.length > 0 && errorCount === 0 && !tooMany;

  const cell = (key: (typeof COLUMNS)[number], value: string) => {
    if (!value) return "—";
    if (key === "position") return tPos(value as "GK");
    if (key === "foot") return tFoot(value as "left");
    return value;
  };

  return (
    <div className="space-y-4">
      <Link href={`/admin/${teamSlug}/players`} className={buttonVariants({ variant: "ghost" })}>
        <ArrowLeft aria-hidden="true" />
        {t("back")}
      </Link>

      <div className="rounded-2xl border-2 border-border bg-card p-4 text-sm">
        <p className="font-semibold">{t("howTo")}</p>
        <p className="mt-1 font-numeric text-base text-ink-soft">{t("columns")}</p>
      </div>

      <label htmlFor="import-text" className="block text-sm font-semibold">
        {t("pasteLabel")}
      </label>
      <textarea
        id="import-text"
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={8}
        spellCheck={false}
        placeholder={"Nguyễn Văn Ưng\tƯng\t10\t2000\tTiền vệ\tPhải\t01/03/2024"}
        className="w-full rounded-xl border-2 border-input bg-card p-3 font-mono text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
      />

      {rows.length > 0 && (
        <>
          <p role="status" className={cn("font-semibold", errorCount ? "text-destructive" : "text-ray")}>
            {tooMany
              ? t("tooMany", { max: MAX_IMPORT_ROWS })
              : errorCount
                ? t("summaryErrors", { total: rows.length, errors: errorCount })
                : t("summaryOk", { total: rows.length })}
          </p>
          <div className="overflow-x-auto rounded-xl border-2 border-border">
            <table className="w-full min-w-[50rem] text-left text-sm">
              <caption className="sr-only">{t("preview")}</caption>
              <thead className="bg-muted">
                <tr>
                  <th scope="col" className="p-2 font-semibold">#</th>
                  {COLUMNS.map((c) => (
                    <th key={c} scope="col" className="p-2 font-semibold">
                      {tp(c)}
                    </th>
                  ))}
                  <th scope="col" className="p-2 font-semibold">{t("problems")}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.line} className={cn("border-t border-border", r.errors.length > 0 && "bg-destructive/10")}>
                    <td className="p-2 font-numeric text-ink-soft">{r.line}</td>
                    {COLUMNS.map((c) => (
                      <td key={c} className="p-2">
                        {cell(c, r.input[c])}
                      </td>
                    ))}
                    <td className="p-2 font-medium text-destructive">
                      {r.errors.map((e) => errorText(e)).join(" · ")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <Button
        size="lg"
        disabled={!canSave || pending}
        onClick={() =>
          startTransition(async () => {
            const result = await importPlayers(teamSlug, rows.map((r) => r.input));
            if (result.ok) {
              toast.success(t("done", { count: result.data.count }));
              startNavigationLoader();
              router.push(`/admin/${teamSlug}/players`);
            } else {
              toast.error(errorText(result.error));
            }
          })
        }
      >
        <Upload aria-hidden="true" />
        {pending ? t("saving") : t("save", { count: rows.length })}
      </Button>
    </div>
  );
}
