"use server";

import { type ActionResult, dbErrorKey, fail, fromZod, ok } from "@/lib/action-result";
import { tags } from "@/lib/cache-tags";
import { teamSettingsSchema } from "@/lib/schemas/team";
import { createClient } from "@/lib/supabase/server";
import { adminContext, refresh } from "./_shared";

export async function updateTeamSettings(teamSlug: string, input: unknown): Promise<ActionResult> {
  const auth = await adminContext(teamSlug);
  if (!auth) return fail("forbidden");
  const parsed = teamSettingsSchema.safeParse(input);
  if (!parsed.success) return fromZod(parsed.error);
  const v = parsed.data;

  const supabase = await createClient();
  const { error } = await supabase
    .from("teams")
    .update({
      name: v.name,
      short_name: v.shortName || null,
      motto: v.motto || null,
      founded_year: v.foundedYear,
      home_city: v.homeCity || null,
      primary_color: v.primaryColor,
      secondary_color: v.secondaryColor,
      bank_bin: v.bankBin || null,
      bank_account_no: v.bankAccountNo || null,
      bank_account_name: v.bankAccountName || null,
      default_field_type: Number(v.defaultFieldType),
      default_kit_id: v.defaultKitId || null,
      rounding_step: Number(v.roundingStep),
    })
    .eq("id", auth.team.id);
  if (error) return fail(dbErrorKey(error));

  refresh(teamSlug, [tags.team(teamSlug)], "/settings");
  return ok();
}

/** Save the storage path of an uploaded logo (or null to remove it). */
export async function setTeamLogo(teamSlug: string, path: string | null): Promise<ActionResult> {
  const auth = await adminContext(teamSlug);
  if (!auth) return fail("forbidden");
  if (path !== null && (!path.startsWith(`${auth.team.id}/logo/`) || path.includes(".."))) {
    return fail("invalid");
  }

  const supabase = await createClient();
  const { data: before } = await supabase.from("teams").select("logo_path").eq("id", auth.team.id).single();
  const { error } = await supabase.from("teams").update({ logo_path: path }).eq("id", auth.team.id);
  if (error) return fail(dbErrorKey(error));

  // Remove the previous file so storage does not fill up.
  if (before?.logo_path && before.logo_path !== path) {
    await supabase.storage.from("team-assets").remove([before.logo_path]);
  }

  refresh(teamSlug, [tags.team(teamSlug)], "/settings");
  return ok();
}
