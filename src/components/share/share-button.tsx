"use client";

import { Share2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Share a generated image (next/og route) with the Web Share API, so it goes
 * straight into Zalo/Messenger as a picture. Where sharing files is not
 * supported (most desktops), the image is downloaded and the page link copied.
 *
 * The image is fetched when the finger/pointer reaches the button (not on
 * page load, so visitors who never share do not download it). iOS Safari
 * only allows navigator.share() right after a tap; if the image arrived too
 * late, a toast offers a fresh "Share" tap.
 */
export function ShareButton({
  imagePath,
  fileName,
  title,
  className,
  size = "default",
  variant = "outline",
}: {
  /** e.g. /eakpam-cumgar/matches/<id>/og (the language is added here) */
  imagePath: string;
  fileName: string;
  title: string;
  className?: string;
  size?: "sm" | "default" | "lg";
  variant?: "outline" | "default" | "secondary";
}) {
  const t = useTranslations("share");
  const locale = useLocale();
  const src = `${imagePath}?lang=${locale}`;
  const ready = useRef<{ src: string; file: Promise<File> } | null>(null);
  const [pending, setPending] = useState(false);

  function load() {
    if (ready.current?.src !== src) {
      const file = fetch(src).then(async (res) => {
        if (!res.ok) throw new Error(`share image ${res.status}`);
        return new File([await res.blob()], `${fileName}.png`, { type: "image/png" });
      });
      file.catch(() => {
        if (ready.current?.file === file) ready.current = null; // retry on the next tap
      });
      ready.current = { src, file };
    }
    return ready.current.file;
  }

  const warm = () => void load().catch(() => undefined);

  async function nativeShare(file: File, url: string): Promise<"done" | "expired" | "unsupported"> {
    if (!navigator.canShare?.({ files: [file] })) return "unsupported";
    try {
      await navigator.share({ files: [file], title, text: `${title}\n${url}` });
      return "done";
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return "done"; // closed the share sheet
      if (error instanceof DOMException && error.name === "NotAllowedError") return "expired"; // tap too long ago
      return "unsupported";
    }
  }

  async function share() {
    setPending(true);
    try {
      const file = await load();
      const url = window.location.href;
      const shared = await nativeShare(file, url);
      if (shared === "done") return;
      if (shared === "expired") {
        // The new tap on the toast button counts as a fresh user gesture.
        toast(t("ready"), { action: { label: t("button"), onClick: () => void nativeShare(file, url) } });
        return;
      }
      const href = URL.createObjectURL(file);
      const a = document.createElement("a");
      a.href = href;
      a.download = file.name;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(href), 2000);
      const copied = await navigator.clipboard?.writeText(url).then(
        () => true,
        () => false,
      );
      toast.success(copied ? t("downloaded") : t("downloadedOnly"));
    } catch {
      toast.error(t("failed"));
    } finally {
      setPending(false);
    }
  }

  return (
    <Button type="button" variant={variant} size={size} onClick={share} onPointerEnter={warm} onPointerDown={warm} onFocus={warm} disabled={pending} className={cn(className)}>
      <Share2 aria-hidden="true" />
      {pending ? t("preparing") : t("button")}
    </Button>
  );
}
