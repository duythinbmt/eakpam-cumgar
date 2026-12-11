"use server";

import { type ActionResult, dbErrorKey, fail, fromZod, ok } from "@/lib/action-result";
import { tags } from "@/lib/cache-tags";
import { uuid } from "@/lib/schemas/common";
import { seasonSchema } from "@/lib/schemas/season";
import { createClient } from "@/lib/supabase/server";
import { adminContext, refresh } from "./_shared";

export async function saveSeason(teamSlug: string, id: string | null, input: unknown): Promise<ActionResult> {
  const auth = await adminContext(teamSlug);
  if (!auth) return fail("forbidden");
  if (id !== null && !uuid.safeParse(id).success) return fail("invalid");
  const parsed = seasonSchema.safeParse(input);
  if (!parsed.success) return fromZod(parsed.error);
  const row = { name: parsed.data.name, starts_on: parsed.data.startsOn, ends_on: parsed.data.endsOn };

  const supabase = await createClient();
  const { error } = id
    ? await supabase.from("seasons").update(row).eq("id", id).eq("team_id", auth.team.id)
    : await supabase.from("seasons").insert({ ...row, team_id: auth.team.id });
  if (error) return fail(dbErrorKey(error));

  refresh(teamSlug, [tags.seasons(auth.team.id)], "/seasons");
  return ok();
}

export async function deleteSeason(teamSlug: string, id: string): Promise<ActionResult> {
  const auth = await adminContext(teamSlug);
  if (!auth) return fail("forbidden");
  if (!uuid.safeParse(id).success) return fail("invalid");

  // Matches keep existing (season_id is set to null by the foreign key).
  const supabase = await createClient();
  const { error } = await supabase.from("seasons").delete().eq("id", id).eq("team_id", auth.team.id);
  if (error) return fail(dbErrorKey(error));

  refresh(teamSlug, [tags.seasons(auth.team.id), tags.matches(auth.team.id)], "/seasons");
  return ok();
}
