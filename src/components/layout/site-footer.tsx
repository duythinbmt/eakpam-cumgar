import { useTranslations } from "next-intl";
import { ElephantMascot } from "@/components/brand/elephant-mascot";
import { ThoCamBand } from "@/components/brand/tho-cam-band";

export function SiteFooter({ teamName }: { teamName: string }) {
  const t = useTranslations("brand");
  return (
    <footer className="mt-16">
      <ThoCamBand />
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-8 pb-28 lg:pb-8">
        <div>
          <p className="font-display text-lg font-extrabold">{teamName}</p>
          <p className="label-caps mt-1 text-ink-soft">{t("footer")}</p>
        </div>
        <ElephantMascot pose="sleeping" className="w-20 opacity-80" />
      </div>
    </footer>
  );
}
