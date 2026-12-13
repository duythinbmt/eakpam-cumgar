"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { BeanCounter } from "@/components/brand/bean-counter";
import { DaQuyBurst } from "@/components/brand/daquy-burst";
import { ElephantDribble } from "@/components/brand/elephant-dribble";
import { ElephantMascot, type ElephantPose } from "@/components/brand/elephant-mascot";
import { FootprintStepper } from "@/components/brand/footprint-stepper";
import { KitShirt, type KitPattern } from "@/components/brand/kit-shirt";
import { PaidStamp } from "@/components/brand/paid-stamp";
import { ThoCamBand } from "@/components/brand/tho-cam-band";
import { OriginCard } from "@/components/player/origin-card";
import { Brewing } from "@/components/states/brewing";
import { EmptyState } from "@/components/states/empty-state";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

// Base palette from docs/PLAN.md 3.1. In Espresso, bazan/ray/daquy are lightened
// for contrast (shown as the second value).
const SWATCHES = [
  ["espresso", "#24160F", null],
  ["roast", "#5A3A26", null],
  ["bazan", "#B5452A", "#E0704F"],
  ["ray", "#2F5D3A", "#6FAE7F"],
  ["cream", "#F4ECDF", null],
  ["crema", "#D9B98C", null],
  ["daquy", "#F2B630", "#F5C14D"],
  ["blossom", "#FFFDF7", null],
] as const;

const POSES: ElephantPose[] = ["waiting", "lost", "celebrating", "sleeping"];

const KITS: { pattern: KitPattern; primary: string; secondary: string; numberColor: string; number: number; name: string }[] = [
  { pattern: "plain", primary: "#B5452A", secondary: "#F4ECDF", numberColor: "#FFFDF7", number: 10, name: "Nguyễn Ưng" },
  { pattern: "stripes", primary: "#2F5D3A", secondary: "#F4ECDF", numberColor: "#F2B630", number: 7, name: "Y Bhin" },
  { pattern: "hoops", primary: "#24160F", secondary: "#F2B630", numberColor: "#FFFDF7", number: 9, name: "H'Hen Niê" },
  { pattern: "halves", primary: "#F4ECDF", secondary: "#B5452A", numberColor: "#24160F", number: 1, name: "Trần Đắk" },
  { pattern: "sash", primary: "#FFFDF7", secondary: "#2F5D3A", numberColor: "#24160F", number: 23, name: "Buôn Đôn" },
];

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4">
      <h3 className="flex items-center gap-3 font-display text-xl font-extrabold">
        {title}
        <span className="h-px flex-1 bg-border" />
      </h3>
      {children}
    </section>
  );
}

export function Showcase({ referenceYear }: { referenceYear: number }) {
  const t = useTranslations();
  const [burst, setBurst] = useState(0);
  const [paid, setPaid] = useState(true);

  return (
    <div className="space-y-10">
      <Section title={t("styleguide.colors")}>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {SWATCHES.map(([name, hex, espresso]) => (
            <li key={name} className="overflow-hidden rounded-xl border-2 border-border bg-card">
              <div className="flex h-14">
                <div className="flex-1" style={{ background: hex }} />
                {espresso && <div className="w-1/3" style={{ background: espresso }} />}
              </div>
              <div className="px-3 py-2">
                <p className="font-semibold">{name}</p>
                <p className="font-numeric text-sm text-ink-soft">
                  {hex}
                  {espresso && ` · ${espresso}`}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </Section>

      <Section title={t("styleguide.typography")}>
        <div className="space-y-2">
          <p className="font-display text-5xl font-extrabold leading-none">{t("styleguide.typeSample")}</p>
          <p className="text-lg">{t("styleguide.typeSample")} — Be Vietnam Pro</p>
          <p className="font-numeric text-5xl font-extrabold">10 · 3–1 · 97.000đ</p>
          <p className="label-caps text-ink-soft">{t("origin.flavor")}</p>
        </div>
      </Section>

      <Section title={t("styleguide.brand")}>
        <ThoCamBand />

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {POSES.map((pose) => (
            <figure key={pose} className="flex flex-col items-center gap-2 rounded-xl border-2 border-border bg-card p-3">
              <ElephantMascot pose={pose} className="w-full max-w-36" />
              <figcaption className="text-center text-xs font-medium text-ink-soft">{t(`mascot.${pose}`)}</figcaption>
            </figure>
          ))}
        </div>

        <div className="flex flex-wrap gap-4">
          {KITS.map((kit) => (
            <figure key={kit.pattern} className="flex flex-col items-center gap-1">
              <KitShirt {...kit} className="w-24" title={t("kit.shirtOf", { number: kit.number, name: kit.name })} />
              <figcaption className="text-xs font-medium text-ink-soft">{t(`kit.${kit.pattern}`)}</figcaption>
            </figure>
          ))}
        </div>

        <div className="max-w-md rounded-xl border-2 border-border bg-card p-4">
          <BeanCounter name="Nguyễn Ưng" defaultValue={3} />
        </div>

        <FootprintStepper
          steps={[t("stepper.info"), t("stepper.attendance"), t("stepper.goals"), t("stepper.money"), t("stepper.save")]}
          current={2}
          done={[0, 1]}
          label={t("stepper.label")}
          progressLabel={t("stepper.progress", { current: 3, total: 5 })}
          className="max-w-xl"
        />

        <div className="flex flex-wrap items-center gap-6">
          <PaidStamp paid label={t("payment.paid")} />
          <PaidStamp paid={false} label={t("payment.unpaid")} />
          <label className="flex items-center gap-3 font-medium">
            <Switch checked={paid} onCheckedChange={setPaid} />
            <PaidStamp key={String(paid)} paid={paid} animate label={paid ? t("payment.paid") : t("payment.unpaid")} />
          </label>
        </div>

        <div className="relative inline-flex">
          <Button onClick={() => setBurst((n) => n + 1)}>{t("styleguide.burst")}</Button>
          <DaQuyBurst trigger={burst} />
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <OriginCard
            referenceYear={referenceYear}
            player={{
              number: 10,
              fullName: "Nguyễn Văn Ưng",
              displayName: "Nguyễn Ưng",
              birthYear: 2000,
              position: "MF",
              foot: "right",
              stats: { matches: 42, goals: 18, attendancePct: 81 },
            }}
          />
          <OriginCard
            referenceYear={referenceYear}
            kit={{ primary: "#2F5D3A", secondary: "#F4ECDF", numberColor: "#F2B630", pattern: "stripes" }}
            player={{ number: 1, fullName: "Y Bhin Êban", birthYear: 1994, position: "GK", foot: "left" }}
          />
        </div>
      </Section>

      <Section title={t("styleguide.ui")}>
        <div className="flex flex-wrap items-center gap-3">
          <Button>{t("admin.newMatch")}</Button>
          <Button variant="ray">{t("payment.paid")}</Button>
          <Button variant="ink">{t("styleguide.confirm")}</Button>
          <Button variant="outline">{t("styleguide.cancel")}</Button>
          <Button variant="secondary">{t("nav.stats")}</Button>
          <Button variant="ghost">{t("nav.more")}</Button>
          <Button variant="destructive">{t("auth.signOut")}</Button>
          <Button variant="link">{t("nav.matches")}</Button>
          <Button size="sm">{t("nav.squad")}</Button>
          <Button size="lg">{t("admin.newMatch")}</Button>
        </div>

        <div className="grid max-w-md gap-3">
          <Input placeholder={t("styleguide.inputPlaceholder")} />
          <label className="flex items-center justify-between gap-3 rounded-xl border-2 border-border bg-card px-4 py-3 font-medium">
            {t("styleguide.switchLabel")}
            <Switch defaultChecked />
          </label>
        </div>

        <Tabs defaultValue="overview" className="max-w-md">
          <TabsList>
            <TabsTrigger value="overview">{t("styleguide.tabOverview")}</TabsTrigger>
            <TabsTrigger value="stats">{t("styleguide.tabStats")}</TabsTrigger>
          </TabsList>
          <TabsContent value="overview" className="pt-3">
            <Card>
              <CardHeader>
                <CardTitle>{t("styleguide.cardTitle")}</CardTitle>
                <CardDescription>{t("brand.tagline")}</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="font-numeric text-2xl font-bold">{t("styleguide.cardBody")}</p>
              </CardContent>
              <CardFooter>
                <PaidStamp paid label={t("payment.paid")} />
              </CardFooter>
            </Card>
          </TabsContent>
          <TabsContent value="stats" className="pt-3">
            <EmptyState pose="sleeping" message={t("states.noData")} />
          </TabsContent>
        </Tabs>

        <div className="flex flex-wrap gap-3">
          <Dialog>
            <DialogTrigger render={<Button variant="outline" />}>{t("styleguide.dialogTrigger")}</DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{t("styleguide.dialogTitle")}</DialogTitle>
                <DialogDescription>{t("styleguide.dialogBody")}</DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <DialogClose render={<Button variant="outline" />}>{t("styleguide.cancel")}</DialogClose>
                <DialogClose render={<Button />}>{t("styleguide.confirm")}</DialogClose>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Sheet>
            <SheetTrigger render={<Button variant="outline" />}>{t("styleguide.sheetTrigger")}</SheetTrigger>
            <SheetContent>
              <SheetHeader>
                <SheetTitle>{t("styleguide.sheetTitle")}</SheetTitle>
              </SheetHeader>
              <div className="px-4">
                <EmptyState message={t("states.emptyPlayers")} />
              </div>
            </SheetContent>
          </Sheet>

          <Button variant="outline" onClick={() => toast.success(t("states.saved"))}>
            {t("styleguide.toastTrigger")}
          </Button>
        </div>
      </Section>

      <Section title={t("styleguide.states")}>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border-2 border-border bg-card">
            <Brewing label={t("brand.loading")} className="py-10" />
          </div>
          <div className="flex flex-col items-center gap-2 rounded-xl border-2 border-border bg-card py-8">
            <ElephantDribble className="w-44" />
            <p className="dribble-dots font-display font-extrabold">{t("brand.dribbling")}</p>
          </div>
          <EmptyState message={t("states.emptyMatches")} />
          <EmptyState pose="celebrating" message={t("states.saved")} />
          <EmptyState pose="lost" message={`${t("states.notFoundTitle")} ${t("states.notFoundBody")}`} />
        </div>
      </Section>
    </div>
  );
}
