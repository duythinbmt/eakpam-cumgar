"use server";

import { type ActionResult, dbErrorKey, fail, fromZod, ok } from "@/lib/action-result";
import { adminSchema } from "@/lib/schemas/admin";
import { createClient } from "@/lib/supabase/server";
import { adminContext, refresh } from "./_shared";

/** Owners only (also enforced by RLS: is_team_owner). */
async function ownerContext(teamSlug: string) {
  const auth = await adminContext(teamSlug);
  return auth && auth.role === "owner" ? auth : null;
}

export async function addAdmin(teamSlug: string, input: unknown): Promise<ActionResult> {
  const auth = await ownerContext(teamSlug);
  if (!auth) return fail("ownersOnly");
  const parsed = adminSchema.safeParse(input);
  if (!parsed.success) return fromZod(parsed.error);

  const supabase = await createClient();
  const { error } = await supabase
    .from("team_admins")
    .insert({ team_id: auth.team.id, email: parsed.data.email, role: parsed.data.role });
  if (error) return fail(dbErrorKey(error));

  refresh(teamSlug, [], "/settings");
  return ok();
}

export async function changeAdminRole(teamSlug: string, input: unknown): Promise<ActionResult> {
  const auth = await ownerContext(teamSlug);
  if (!auth) return fail("ownersOnly");
  const parsed = adminSchema.safeParse(input);
  if (!parsed.success) return fromZod(parsed.error);

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("team_admins")
    .update({ role: parsed.data.role })
    .eq("team_id", auth.team.id)
    .eq("email", parsed.data.email)
    .select("email");
  if (error) return fail(dbErrorKey(error));
  if (!data?.length) return fail("notFound");

  refresh(teamSlug, [], "/settings");
  return ok();
}

export async function removeAdmin(teamSlug: string, email: string): Promise<ActionResult> {
  const auth = await ownerContext(teamSlug);
  if (!auth) return fail("ownersOnly");
  const parsed = adminSchema.shape.email.safeParse(email);
  if (!parsed.success) return fail("invalidEmail");

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("team_admins")
    .delete()
    .eq("team_id", auth.team.id)
    .eq("email", parsed.data)
    .select("email");
  if (error) return fail(dbErrorKey(error));
  if (!data?.length) return fail("notFound");

  refresh(teamSlug, [], "/settings");
  return ok();
}
