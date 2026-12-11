import "server-only";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

export type AdminRole = "owner" | "admin";

export type TeamAdminResult =
  | {
      ok: true;
      email: string;
      role: AdminRole;
      team: { id: string; slug: string; name: string };
    }
  | { ok: false; email: string };

/**
 * Verifies the signed-in user is an admin of the team with this slug.
 * Call it in app/admin/[team]/layout.tsx AND at the top of every admin
 * Server Action. RLS in the database is still the final guard.
 *
 * - not signed in  -> redirect to /admin/login
 * - unknown team   -> notFound()
 * - not an admin   -> { ok: false }
 */
export const requireTeamAdmin = cache(async (teamSlug: string): Promise<TeamAdminResult> => {
  const supabase = await createClient();

  const { data: claimsData } = await supabase.auth.getClaims();
  const email = String(claimsData?.claims?.email ?? "").toLowerCase();
  if (!claimsData?.claims || !email) {
    redirect(`/admin/login?next=${encodeURIComponent(`/admin/${teamSlug}`)}`);
  }

  const { data: team, error } = await supabase
    .from("teams")
    .select("id, slug, name")
    .eq("slug", teamSlug)
    .maybeSingle();
  if (error) throw new Error(`Failed to load team: ${error.message}`);
  if (!team) notFound();

  const { data: role, error: roleError } = await supabase.rpc("my_team_role", {
    p_team: team.id,
  });
  if (roleError) throw new Error(`Failed to check admin role: ${roleError.message}`);
  if (role !== "owner" && role !== "admin") return { ok: false, email };

  return { ok: true, email, role, team };
});
