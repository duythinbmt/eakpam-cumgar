"use server";

import { type ActionResult, dbErrorKey, fail, fromZod, ok } from "@/lib/action-result";
import { tags } from "@/lib/cache-tags";
import { uuid } from "@/lib/schemas/common";
import { kitSchema } from "@/lib/schemas/kit";
import { createClient } from "@/lib/supabase/server";
import { adminContext, refresh } from "./_shared";

function done(teamSlug: string, teamId: string) {
  // Kits are drawn on match reports, lineups, cards and share images; the
  // team row carries the default kit's colours.
  refresh(teamSlug, [tags.kits(teamId), tags.team(teamSlug), tags.matches(teamId), tags.lineups(teamId)], "/kits");
}

export async function saveKit(teamSlug: string, id: string | null, input: unknown): Promise<ActionResult<{ id: string }>> {
  const auth = await adminContext(teamSlug);
  if (!auth) return fail("forbidden");
  if (id !== null && !uuid.safeParse(id).success) return fail("invalid");
  const parsed = kitSchema.safeParse(input);
  if (!parsed.success) return fromZod(parsed.error);
  const k = parsed.data;
  const teamId = auth.team.id;

  const row = {
    name: k.name,
    kind: k.kind,
    season_label: k.seasonLabel || null,
    primary_color: k.primaryColor,
    secondary_color: k.secondaryColor,
    number_color: k.numberColor,
    pattern: k.pattern,
    description: k.description || null,
    sort_order: k.sortOrder,
  };
  const supabase = await createClient();
  const saved = id
    ? await supabase.from("kits").update(row).eq("id", id).eq("team_id", teamId).select("id").maybeSingle()
    : await supabase.from("kits").insert({ ...row, team_id: teamId }).select("id").single();
  if (saved.error) return fail(dbErrorKey(saved.error));
  if (!saved.data) return fail("notFound");

  // Default kit lives on the team row.
  const { data: team } = await supabase.from("teams").select("default_kit_id").eq("id", teamId).single();
  const isDefaultNow = team?.default_kit_id === saved.data.id;
  if (k.isDefault !== isDefaultNow) {
    const { error } = await supabase
      .from("teams")
      .update({ default_kit_id: k.isDefault ? saved.data.id : null })
      .eq("id", teamId);
    if (error) return fail(dbErrorKey(error));
  }

  done(teamSlug, teamId);
  return ok({ id: saved.data.id });
}

/** Save the storage path of a kit photo (or null to remove it); the old file is deleted. */
export async function setKitPhoto(teamSlug: string, id: string, path: string | null): Promise<ActionResult> {
  const auth = await adminContext(teamSlug);
  if (!auth) return fail("forbidden");
  if (!uuid.safeParse(id).success) return fail("invalid");
  if (path !== null && (!path.startsWith(`${auth.team.id}/kits/`) || path.includes(".."))) return fail("invalid");

  const supabase = await createClient();
  const { data: before, error: readError } = await supabase
    .from("kits")
    .select("image_path")
    .eq("id", id)
    .eq("team_id", auth.team.id)
    .maybeSingle();
  if (readError) return fail(dbErrorKey(readError));
  if (!before) return fail("notFound");
  const { error } = await supabase.from("kits").update({ image_path: path }).eq("id", id).eq("team_id", auth.team.id);
  if (error) return fail(dbErrorKey(error));
  if (before.image_path && before.image_path !== path) {
    await supabase.storage.from("team-assets").remove([before.image_path]);
  }

  done(teamSlug, auth.team.id);
  return ok();
}

/** Matches and lineups keep existing; their kit is cleared by the foreign keys. */
export async function deleteKit(teamSlug: string, id: string): Promise<ActionResult> {
  const auth = await adminContext(teamSlug);
  if (!auth) return fail("forbidden");
  if (!uuid.safeParse(id).success) return fail("invalid");

  const supabase = await createClient();
  const { data: deleted, error } = await supabase
    .from("kits")
    .delete()
    .eq("id", id)
    .eq("team_id", auth.team.id)
    .select("image_path")
    .maybeSingle();
  if (error) return fail(dbErrorKey(error));
  if (deleted?.image_path) await supabase.storage.from("team-assets").remove([deleted.image_path]);

  done(teamSlug, auth.team.id);
  return ok();
}
