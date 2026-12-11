"use client";

import { useTranslations } from "next-intl";
import { Brewing } from "@/components/states/brewing";

export default function Loading() {
  const t = useTranslations("brand");
  return <Brewing label={t("loading")} />;
}
