"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { ElephantMascot } from "@/components/brand/elephant-mascot";
import { ThoCamBand } from "@/components/brand/tho-cam-band";
import { buttonVariants } from "@/components/ui/button";

/** "The elephant wandered off" 404 page. */
export function NotFoundView({ homeHref = "/" }: { homeHref?: string }) {
  const t = useTranslations("states");
  return (
    <div className="mx-auto flex min-h-[70dvh] w-full max-w-md flex-col items-center justify-center gap-5 px-6 py-12 text-center">
      <p className="font-numeric text-7xl font-extrabold leading-none text-bazan">404</p>
      <ElephantMascot pose="lost" className="w-52" title={t("notFoundTitle")} />
      <div className="space-y-1">
        <h1 className="font-display text-3xl font-extrabold">{t("notFoundTitle")}</h1>
        <p className="text-ink-soft">{t("notFoundBody")}</p>
      </div>
      <ThoCamBand className="max-w-48" height={10} />
      <Link href={homeHref} className={buttonVariants({ size: "lg" })}>
        {t("backHome")}
      </Link>
    </div>
  );
}
