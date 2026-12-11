import { Suspense } from "react";

// Placeholder until Phase 2 builds the Club Hub.
export default function TeamPage({ params }: PageProps<"/[team]">) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col justify-center gap-2 p-6">
      <Suspense fallback={null}>
        <TeamSlug params={params} />
      </Suspense>
      <p className="text-neutral-600">Trang đội đang được xây dựng.</p>
    </main>
  );
}

async function TeamSlug({ params }: { params: Promise<{ team: string }> }) {
  const { team } = await params;
  return <h1 className="text-2xl font-bold">{team}</h1>;
}
