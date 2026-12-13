import { ChevronDown } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations } from "next-intl/server";
import { PayAllButtons } from "@/components/billing/pay-all-buttons";
import { VietQrSheet } from "@/components/billing/vietqr-sheet";
import { PaidStamp } from "@/components/brand/paid-stamp";
import { ShareButton } from "@/components/share/share-button";
import { EmptyState } from "@/components/states/empty-state";
import { formatVnd } from "@/lib/money";
import { type BillingPerson, getBilling } from "@/lib/public-data";
import { getTeamBySlug } from "@/lib/teams";
import { cn } from "@/lib/utils";
import { accountFor, type TeamBankAccount } from "@/lib/bank-accounts";
import { canUseVietQr, dayMonthInZone, transferNote } from "@/lib/vietqr";

export async function generateMetadata({ params }: PageProps<"/[team]/billing">): Promise<Metadata> {
  const { team: slug } = await params;
  const [team, t] = await Promise.all([getTeamBySlug(slug), getTranslations("nav")]);
  return { title: team ? `${t("dues")} · ${team.name}` : t("dues"), openGraph: { images: [{ url: `/${slug}/billing/og`, width: 1080, height: 1350 }] } };
}

export default async function BillingPage({ params }: PageProps<"/[team]/billing">) {
  const { team: slug } = await params;
  const team = await getTeamBySlug(slug);
  if (!team) notFound();
  const [{ people, totals }, t, format] = await Promise.all([getBilling(team.id), getTranslations("billing"), getFormatter()]);
  const accounts = team.bankAccounts.filter(canUseVietQr);
  const members = people.filter((p) => !p.isGuest);
  const guests = people.filter((p) => p.isGuest);
  const debtors = people.filter((p) => p.outstanding > 0).length;

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <p className="label-caps text-bazan">{team.name}</p>
        <h1 className="font-display text-4xl font-extrabold">{t("title")}</h1>
        <p className="text-ink-soft">{t("description")}</p>
        <ShareButton imagePath={`/${slug}/billing/og`} fileName="cong-no" title={`${t("title")} · ${team.name}`} className="mt-2" />
      </header>

      <dl className="grid grid-cols-3 overflow-hidden rounded-2xl border-2 border-espresso bg-card dark:border-crema/50">
        <div className="p-3 sm:p-4">
          <dt className="label-caps text-ink-soft">{t("totalDue")}</dt>
          <dd className="font-numeric text-xl font-extrabold sm:text-3xl">{formatVnd(totals.due)}</dd>
        </div>
        <div className="border-x-2 border-dashed border-border p-3 sm:p-4">
          <dt className="label-caps text-ink-soft">{t("totalPaid")}</dt>
          <dd className="font-numeric text-xl font-extrabold text-ray sm:text-3xl">{formatVnd(totals.paid)}</dd>
        </div>
        <div className="p-3 sm:p-4">
          <dt className="label-caps text-ink-soft">{t("totalOutstanding")}</dt>
          <dd className="font-numeric text-xl font-extrabold text-bazan sm:text-3xl">{formatVnd(totals.outstanding)}</dd>
        </div>
      </dl>
      {people.length > 0 && <p className="text-sm text-ink-soft">{t("debtors", { count: debtors })}</p>}

      {people.length === 0 ? (
        <EmptyState pose="sleeping" message={t("empty")} />
      ) : (
        <>
          <PeopleList people={members} slug={slug} accounts={accounts} t={t} format={format} />
          {guests.length > 0 && (
            <section aria-labelledby="guests" className="space-y-2">
              <h2 id="guests" className="font-display text-xl font-extrabold">
                {t("guests")}
              </h2>
              <PeopleList people={guests} slug={slug} accounts={accounts} t={t} format={format} />
            </section>
          )}
        </>
      )}
      {accounts.length === 0 && people.length > 0 && <p className="text-sm text-ink-soft">{t("noBank")}</p>}
    </div>
  );
}

function PeopleList({
  people,
  slug,
  accounts,
  t,
  format,
}: {
  people: BillingPerson[];
  slug: string;
  accounts: TeamBankAccount[];
  t: Awaited<ReturnType<typeof getTranslations<"billing">>>;
  format: Awaited<ReturnType<typeof getFormatter>>;
}) {
  return (
    <ul className="grid gap-2">
      {people.map((p) => (
        <li key={p.key} className={cn("rounded-2xl border-2 bg-card", p.outstanding > 0 ? "border-bazan/50" : "border-border")}>
          <details className="group">
            <summary className="flex cursor-pointer list-none items-center gap-3 p-3 [&::-webkit-details-marker]:hidden">
              <span className="w-7 shrink-0 font-numeric text-lg text-ink-soft">{p.number ?? ""}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{p.name}</span>
                <span className="block text-xs text-ink-soft">
                  {t("rowSummary", { matches: p.matches, due: formatVnd(p.totalDue), paid: formatVnd(p.totalPaid) })}
                </span>
              </span>
              {p.outstanding > 0 ? (
                <span className="text-right">
                  <span className="label-caps block text-ink-soft">{t("owes")}</span>
                  <span className="font-numeric text-xl font-extrabold text-bazan">{formatVnd(p.outstanding)}</span>
                </span>
              ) : (
                <PaidStamp paid label={t("settled")} className="text-xs" />
              )}
              <ChevronDown className="size-5 shrink-0 text-ink-soft transition-transform group-open:rotate-180" aria-hidden="true" />
            </summary>
            <div className="space-y-3 border-t-2 border-dashed border-border p-3">
              {p.outstanding > 0 && (
                <PayAllButtons
                  accounts={accounts}
                  lines={p.lines}
                  name={p.name}
                  title={t("payAllTitle", { name: p.name })}
                  label={(amount) => t("payAll", { amount: formatVnd(amount) })}
                  labelTo={(amount, account) => t("payAllTo", { amount: formatVnd(amount), account })}
                />
              )}
              <ul className="divide-y divide-dashed divide-border text-sm">
                {p.lines.map((l) => {
                  const bank = accountFor(accounts, l.bankAccountId);
                  return (
                  <li key={l.participantId} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
                    <Link href={`/${slug}/matches/${l.matchId}`} className="min-w-0 flex-1 truncate underline-offset-4 hover:underline">
                      <span className="font-numeric text-ink-soft">{format.dateTime(new Date(l.playedAt), { day: "2-digit", month: "2-digit" })}</span>{" "}
                      <span className="font-medium">{l.label}</span>
                    </Link>
                    <span className="font-numeric font-bold">{formatVnd(l.amount)}</span>
                    <PaidStamp paid={l.isPaid} label={l.isPaid ? t("paid") : t("unpaid")} className="text-xs" />
                    {!l.isPaid && l.amount > 0 && bank && (
                      <VietQrSheet bank={bank} amount={l.amount} note={transferNote(p.name, dayMonthInZone(l.playedAt))} title={t("qrTitle", { name: p.name })} />
                    )}
                  </li>
                  );
                })}
              </ul>
            </div>
          </details>
        </li>
      ))}
    </ul>
  );
}
