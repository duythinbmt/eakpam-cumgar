"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { KitShirt } from "@/components/brand/kit-shirt";
import { ThoCamBand } from "@/components/brand/tho-cam-band";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import type { PublicKit } from "@/lib/public-data";

export function KitGallery({ groups, teamLabel }: { groups: { title: string; kits: PublicKit[] }[]; teamLabel: string }) {
  const t = useTranslations("kits");
  const tk = useTranslations("kit");
  const [open, setOpen] = useState<PublicKit | null>(null);

  return (
    <>
      {groups.map((g) => (
        <section key={g.title} className="space-y-3">
          <h2 className="font-display text-2xl font-extrabold">{g.title}</h2>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {g.kits.map((k) => (
              <li key={k.id}>
                <button
                  type="button"
                  onClick={() => setOpen(k)}
                  aria-label={t("details", { name: k.name })}
                  className="flex h-full w-full flex-col overflow-hidden rounded-2xl border-2 border-border bg-card text-left transition-transform hover:-translate-y-0.5 hover:border-espresso dark:hover:border-crema/60"
                >
                  <span className="flex justify-center bg-muted bg-burlap p-4">
                    <KitShirt {...k.colors} number={10} className="w-24 sm:w-28" />
                  </span>
                  <ThoCamBand height={8} />
                  <span className="space-y-0.5 p-3">
                    <span className="block font-display font-extrabold leading-tight">{k.name}</span>
                    <span className="label-caps block text-ink-soft">{t(`kinds.${k.kind}`)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <Sheet open={open !== null} onOpenChange={(o) => !o && setOpen(null)}>
        <SheetContent side="bottom" className="mx-auto max-h-[92dvh] max-w-lg overflow-y-auto rounded-t-3xl pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          {open && (
            <>
              <SheetHeader>
                <SheetTitle className="font-display text-2xl font-extrabold">{open.name}</SheetTitle>
                <SheetDescription>
                  {t(`kinds.${open.kind}`)}
                  {open.seasonLabel ? ` · ${open.seasonLabel}` : ""} · {tk(open.colors.pattern)}
                </SheetDescription>
              </SheetHeader>
              <div className="space-y-4 px-4">
                <div className="flex justify-center rounded-2xl bg-muted bg-burlap p-6">
                  <KitShirt {...open.colors} number={10} name={teamLabel} className="w-44" />
                </div>
                {open.imageUrl && (
                  <Image
                    src={open.imageUrl}
                    alt={t("photoAlt", { name: open.name })}
                    width={800}
                    height={800}
                    sizes="(max-width: 640px) 100vw, 560px"
                    className="h-auto w-full rounded-2xl border-2 border-border object-cover"
                  />
                )}
                <dl className="flex gap-2">
                  {(["primary", "secondary", "number"] as const).map((c) => {
                    const value = c === "primary" ? open.colors.primary : c === "secondary" ? open.colors.secondary : open.colors.numberColor;
                    return (
                      <div key={c} className="flex flex-1 items-center gap-2 rounded-xl border-2 border-border p-2">
                        <span className="size-6 shrink-0 rounded-full border-2 border-espresso" style={{ background: value }} aria-hidden="true" />
                        <span>
                          <dt className="label-caps text-ink-soft">{t(c)}</dt>
                          <dd className="font-numeric text-sm uppercase">{value}</dd>
                        </span>
                      </div>
                    );
                  })}
                </dl>
                {open.description && <p className="whitespace-pre-line text-ink-soft">{open.description}</p>}
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </>
  );
}
