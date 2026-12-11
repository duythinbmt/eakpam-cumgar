import { ExternalLink, Plus } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { requireTeamAdmin } from "@/lib/auth";

export default function AdminTeamPage({ params }: PageProps<"/admin/[team]">) {
  return (
    <Suspense fallback={null}>
      <Dashboard params={params} />
    </Suspense>
  );
}

async function Dashboard({ params }: { params: Promise<{ team: string }> }) {
  const { team } = await params;
  const [result, t] = await Promise.all([requireTeamAdmin(team), getTranslations("admin")]);
  if (!result.ok) return null;

  return (
    <div className="space-y-5">
      <div className="space-y-1">
        <h1 className="font-display text-2xl font-extrabold">{t("hello", { email: result.email })}</h1>
        <p className="text-ink-soft">
          {result.team.name} · {result.role === "owner" ? t("roleOwner") : t("roleAdmin")}
        </p>
      </div>
      {/* "New match" becomes active in Phase 3. */}
      <Button size="lg" className="h-16 w-full text-lg" disabled>
        <Plus aria-hidden="true" />
        {t("newMatch")}
      </Button>
      <Link href={`/${result.team.slug}`} className={buttonVariants({ variant: "outline" })}>
        <ExternalLink aria-hidden="true" />
        {t("viewSite")}
      </Link>
    </div>
  );
}
