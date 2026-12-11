import { ExternalLink, Pencil, Plus } from "lucide-react";
import Link from "next/link";
import { getFormatter, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { RefreshPublicButton } from "@/components/admin/refresh-public-button";
import { EmptyState } from "@/components/states/empty-state";
import { buttonVariants } from "@/components/ui/button";
import { requireTeamAdmin } from "@/lib/auth";
import { listRecentMatches } from "@/lib/match-sheet-data";
import { formatVnd } from "@/lib/money";
import { cn } from "@/lib/utils";

export default function AdminTeamPage({ params }: PageProps<"/admin/[team]">) {
  return (
    <Suspense fallback={null}>
      <Dashboard params={params} />
    </Suspense>
  );
}

async function Dashboard({ params }: { params: Promise<{ team: string }> }) {
  const { team } = await params;
  const auth = await requireTeamAdmin(team);
  if (!auth.ok) return null;
  const [matches, t, format] = await Promise.all([
    listRecentMatches(auth.team.id, 5),
    getTranslations("admin"),
    getFormatter(),
  ]);

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="font-display text-2xl font-extrabold">{t("hello", { email: auth.email })}</h1>
        <p className="text-ink-soft">
          {auth.team.name} · {auth.role === "owner" ? t("roleOwner") : t("roleAdmin")}
        </p>
      </div>

      <Link
        href={`/admin/${auth.team.slug}/matches/new`}
        className={cn(buttonVariants({ size: "lg" }), "h-20 w-full text-xl")}
      >
        <Plus className="size-7" aria-hidden="true" />
        {t("newMatch")}
      </Link>

      <section className="space-y-3">
        <h2 className="font-display text-xl font-extrabold">{t("recentMatches")}</h2>
        {matches.length === 0 ? (
          <EmptyState message={t("noMatches")} />
        ) : (
          <ul className="grid gap-2">
            {matches.map((m) => (
              <li key={m.id} className="flex items-center gap-3 rounded-2xl border-2 border-border bg-card p-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">
                    {m.type === "internal"
                      ? `${m.side_a_name ?? "A"} – ${m.side_b_name ?? "B"}`
                      : (m.opponent_name ?? "—")}
                    {m.status === "draft" && <span className="ml-2 label-caps text-bazan">{t("draft")}</span>}
                  </p>
                  <p className="text-sm text-ink-soft">
                    {format.dateTime(new Date(m.played_at), { dateStyle: "medium" })} · {t("people", { count: m.participantCount })} ·{" "}
                    {formatVnd(m.total_cost)}
                  </p>
                </div>
                <span className="font-numeric text-2xl font-extrabold">
                  {m.goals_for}–{m.goals_against}
                </span>
                <Link
                  href={`/admin/${auth.team.slug}/matches/${m.id}/edit`}
                  className={buttonVariants({ variant: "outline", size: "icon" })}
                  aria-label={t("editMatch")}
                >
                  <Pencil />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="flex flex-wrap items-start gap-3">
        <Link href={`/${auth.team.slug}`} className={buttonVariants({ variant: "outline" })}>
          <ExternalLink aria-hidden="true" />
          {t("viewSite")}
        </Link>
        <RefreshPublicButton teamSlug={auth.team.slug} />
      </div>
    </div>
  );
}
