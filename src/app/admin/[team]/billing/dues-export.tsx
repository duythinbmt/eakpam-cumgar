"use client";

import { Copy, Download, ImageOff, Share2, ZoomIn } from "lucide-react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useState, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { NativeSelect } from "@/components/ui/native-select";

const noSubscribe = () => () => {};
/** Phones can share image files (Zalo/Messenger); most desktops cannot. */
const canShareFiles = () => !!navigator.canShare?.({ files: [new File([""], "x.png", { type: "image/png" })] });

export type DuesExportMatch = {
  id: string;
  label: string;
  playedAt: string;
  unpaid: number;
  /** Changes whenever someone's payment changes, so the preview reloads. */
  version: string;
};

/**
 * "Ảnh thu tiền": pick a match, preview the generated image, then copy it
 * (paste straight into Zalo/Messenger on a computer), download it, or share
 * it from a phone.
 */
export function DuesExport({ teamSlug, matches }: { teamSlug: string; matches: DuesExportMatch[] }) {
  const t = useTranslations("adminBilling");
  const format = useFormatter();
  const locale = useLocale();
  const [matchId, setMatchId] = useState(matches[0]?.id ?? "");
  const [busy, setBusy] = useState(false);
  // The image takes a moment to generate: show a placeholder until this src has loaded (or failed).
  const [loaded, setLoaded] = useState<{ src: string; ok: boolean } | null>(null);
  const canShare = useSyncExternalStore(noSubscribe, canShareFiles, () => false);
  const match = matches.find((m) => m.id === matchId) ?? matches[0];

  if (!match) return null;
  const src = `/admin/${teamSlug}/billing/${match.id}/image?lang=${locale}&v=${match.version}`;
  const ready = loaded?.src === src && loaded.ok;
  const failed = loaded?.src === src && !loaded.ok;
  const fileName = `thu-tien-${match.playedAt.slice(8, 10)}${match.playedAt.slice(5, 7)}.png`;
  const dateText = (iso: string) => format.dateTime(new Date(iso), { day: "2-digit", month: "2-digit", year: "numeric" });

  async function blob() {
    const res = await fetch(src);
    if (!res.ok) throw new Error(`dues image ${res.status}`);
    return res.blob();
  }

  async function run(action: () => Promise<void>) {
    setBusy(true);
    try {
      await action();
    } finally {
      setBusy(false);
    }
  }

  const copy = () =>
    run(async () => {
      if (typeof ClipboardItem === "undefined" || !navigator.clipboard?.write) {
        toast.error(t("exportCopyFailed"));
        return;
      }
      try {
        // A promise inside ClipboardItem keeps Safari's user-gesture window open while the image loads.
        await navigator.clipboard.write([new ClipboardItem({ "image/png": blob() })]);
        toast.success(t("exportCopied"));
      } catch {
        toast.error(t("exportCopyFailed"));
      }
    });

  const download = () =>
    run(async () => {
      try {
        const href = URL.createObjectURL(await blob());
        const a = document.createElement("a");
        a.href = href;
        a.download = fileName;
        a.click();
        window.setTimeout(() => URL.revokeObjectURL(href), 2000);
      } catch {
        toast.error(t("exportFailed"));
      }
    });

  const share = () =>
    run(async () => {
      let file: File;
      try {
        file = new File([await blob()], fileName, { type: "image/png" });
      } catch {
        toast.error(t("exportFailed"));
        return;
      }
      const send = () => navigator.share({ files: [file], title: t("exportTitle") });
      try {
        await send();
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return; // closed the share sheet
        if (error instanceof DOMException && error.name === "NotAllowedError") {
          // iOS: the image arrived too long after the tap; a fresh tap on the toast counts as a new gesture.
          toast(t("exportTitle"), { action: { label: t("exportShare"), onClick: () => void send().catch(() => undefined) } });
          return;
        }
        toast.error(t("exportFailed"));
      }
    });

  return (
    <section aria-labelledby="dues-export" className="space-y-3 rounded-2xl border-2 border-espresso bg-card p-4 dark:border-crema/50">
      <div>
        <h2 id="dues-export" className="font-display text-xl font-extrabold">
          {t("exportTitle")}
        </h2>
        <p className="text-sm text-ink-soft">{t("exportDescription")}</p>
      </div>
      <label className="block space-y-1">
        <span className="text-sm font-semibold">{t("exportMatch")}</span>
        <NativeSelect value={match.id} onChange={(e) => setMatchId(e.target.value)}>
          {matches.map((m) => (
            <option key={m.id} value={m.id}>
              {dateText(m.playedAt)} · {m.label}
              {m.unpaid > 0 ? ` · ${t("exportUnpaidCount", { count: m.unpaid })}` : " ✓"}
            </option>
          ))}
        </NativeSelect>
      </label>

      <Dialog>
        <DialogTrigger
          disabled={!ready}
          render={
            <button
              type="button"
              className="group relative mx-auto block w-full max-w-xl overflow-hidden rounded-xl border-2 border-border bg-cream focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
              aria-label={t("exportZoom")}
            />
          }
        >
          {failed ? (
            <span className="flex aspect-[4/5] flex-col items-center justify-center gap-2 p-6 text-ink-soft">
              <ImageOff className="size-8" aria-hidden="true" />
              {t("exportFailed")}
            </span>
          ) : (
            <>
              {!ready && (
                <span className="flex aspect-[4/5] animate-pulse items-center justify-center text-sm font-semibold text-ink-soft">{t("exportWorking")}</span>
              )}
              {/* eslint-disable-next-line @next/next/no-img-element -- generated PNG from our own route, never cached */}
              <img
                key={src}
                src={src}
                alt={t("exportPreviewAlt", { match: match.label })}
                className={ready ? "block w-full" : "absolute h-px w-px opacity-0"}
                onLoad={() => setLoaded({ src, ok: true })}
                onError={() => setLoaded({ src, ok: false })}
              />
              {ready && (
                <span className="absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-full bg-espresso/85 px-3 py-1.5 text-xs font-semibold text-cream opacity-90 transition-opacity group-hover:opacity-100">
                  <ZoomIn className="size-4" aria-hidden="true" />
                  {t("exportZoom")}
                </span>
              )}
            </>
          )}
        </DialogTrigger>
        <DialogContent className="max-h-[94dvh] overflow-y-auto p-2 pt-12 sm:max-w-[min(1080px,calc(100%-2rem))]">
          <DialogTitle className="sr-only">{t("exportPreviewAlt", { match: match.label })}</DialogTitle>
          {/* Same URL as the preview, so the browser normally reuses the image it already has. */}
          {/* eslint-disable-next-line @next/next/no-img-element -- generated PNG from our own route */}
          <img src={src} alt={t("exportPreviewAlt", { match: match.label })} className="w-full rounded-lg" />
        </DialogContent>
      </Dialog>

      <div className="grid gap-2 sm:grid-cols-3">
        <Button onClick={copy} disabled={busy}>
          <Copy aria-hidden="true" />
          {busy ? t("exportWorking") : t("exportCopy")}
        </Button>
        <Button variant="outline" onClick={download} disabled={busy}>
          <Download aria-hidden="true" />
          {t("exportDownload")}
        </Button>
        {canShare && (
          <Button variant="outline" onClick={share} disabled={busy}>
            <Share2 aria-hidden="true" />
            {t("exportShare")}
          </Button>
        )}
      </div>
    </section>
  );
}
