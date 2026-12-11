import { Suspense } from "react";
import { SignOutButton } from "@/components/sign-out-button";
import { requireTeamAdmin } from "@/lib/auth";

export default function AdminTeamPage({ params }: PageProps<"/admin/[team]">) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-4 p-6">
      <Suspense fallback={null}>
        <Greeting params={params} />
      </Suspense>
      <SignOutButton />
    </main>
  );
}

async function Greeting({ params }: { params: Promise<{ team: string }> }) {
  const { team } = await params;
  const result = await requireTeamAdmin(team);
  if (!result.ok) return null;
  return (
    <div className="space-y-1">
      <h1 className="text-2xl font-bold">Xin chào Admin {result.email}</h1>
      <p className="text-sm text-neutral-600">
        {result.team.name} · {result.role === "owner" ? "Owner" : "Admin"}
      </p>
    </div>
  );
}
