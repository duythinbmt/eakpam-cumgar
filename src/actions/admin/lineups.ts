"use server";

import { type ActionResult, dbErrorKey, fail, fromZod, ok } from "@/lib/action-result";
import { tags } from "@/lib/cache-tags";
import type { SlotRow } from "@/lib/lineup";
import { uuid } from "@/lib/schemas/common";
import { lineupSchema } from "@/lib/schemas/lineup";
import { createClient } from "@/lib/supabase/server";
import { adminContext, refresh } from "./_shared";

type Supabase = Awaited<ReturnType<typeof createClient>>;

const SLOT_COLUMNS = "slot_key, is_bench, player_id, guest_name, jersey_number";

function done(teamSlug: string, teamId: string) {
  // Lineups feed the tactics pages, match reports and player profiles.
  refresh(teamSlug, [tags.lineups(teamId)], "/tactics");
}

/** A match has at most one lineup: free the match before attaching another one. */
async function freeMatch(supabase: Supabase, teamId: string, matchId: string, keepId: string | null) {
  let query = supabase.from("lineups").update({ match_id: null }).eq("team_id", teamId).eq("match_id", matchId);
  if (keepId) query = query.neq("id", keepId);
  return query;
}

/**
 * Replace a lineup's slots. PostgREST has no multi-statement transaction, so
 * the previous slots are put back if the insert fails.
 */
async function replaceSlots(supabase: Supabase, lineupId: string, slots: SlotRow[]) {
  const { data: before, error: readError } = await supabase.from("lineup_slots").select(SLOT_COLUMNS).eq("lineup_id", lineupId);
  if (readError) return readError;
  const { error: deleteError } = await supabase.from("lineup_slots").delete().eq("lineup_id", lineupId);
  if (deleteError) return deleteError;
  if (slots.length === 0) return null;
  const { error } = await supabase.from("lineup_slots").insert(slots.map((s) => ({ ...s, lineup_id: lineupId })));
  if (error && before.length > 0) {
    await supabase.from("lineup_slots").insert(before.map((s) => ({ ...s, lineup_id: lineupId })));
  }
  return error;
}

export async function saveLineup(teamSlug: string, input: unknown): Promise<ActionResult<{ id: string }>> {
  const auth = await adminContext(teamSlug);
  if (!auth) return fail("forbidden");
  const parsed = lineupSchema.safeParse(input);
  if (!parsed.success) return fromZod(parsed.error);
  const l = parsed.data;
  const teamId = auth.team.id;
  const supabase = await createClient();

  if (l.matchId) {
    const { error } = await freeMatch(supabase, teamId, l.matchId, l.id);
    if (error) return fail(dbErrorKey(error));
  }

  const row = {
    name: l.name,
    field_type: l.fieldType,
    formation: l.formation,
    kit_id: l.kitId || null,
    match_id: l.isTemplate ? null : l.matchId || null,
    is_template: l.isTemplate,
  };
  const saved = l.id
    ? await supabase.from("lineups").update(row).eq("id", l.id).eq("team_id", teamId).select("id").maybeSingle()
    : await supabase.from("lineups").insert({ ...row, team_id: teamId }).select("id").single();
  if (saved.error) return fail(dbErrorKey(saved.error));
  if (!saved.data) return fail("notFound");

  const slotError = await replaceSlots(supabase, saved.data.id, l.slots);
  if (slotError) {
    console.error("save lineup slots failed", slotError);
    return fail(dbErrorKey(slotError));
  }

  done(teamSlug, teamId);
  return ok({ id: saved.data.id });
}

/** Copy a lineup (with its slots). The copy is never attached to a match unless matchId is given. */
async function copyLineup(
  supabase: Supabase,
  teamId: string,
  id: string,
  opts: { name: string; isTemplate: boolean; matchId: string | null },
): Promise<ActionResult<{ id: string }>> {
  const { data: source, error } = await supabase
    .from("lineups")
    .select(`field_type, formation, kit_id, lineup_slots(${SLOT_COLUMNS})`)
    .eq("id", id)
    .eq("team_id", teamId)
    .maybeSingle();
  if (error) return fail(dbErrorKey(error));
  if (!source) return fail("notFound");

  const { data: copy, error: insertError } = await supabase
    .from("lineups")
    .insert({
      team_id: teamId,
      name: opts.name,
      field_type: source.field_type,
      formation: source.formation,
      kit_id: source.kit_id,
      is_template: opts.isTemplate,
      match_id: opts.matchId,
    })
    .select("id")
    .single();
  if (insertError) return fail(dbErrorKey(insertError));

  if (source.lineup_slots.length > 0) {
    const { error: slotError } = await supabase
      .from("lineup_slots")
      .insert(source.lineup_slots.map((s) => ({ ...s, lineup_id: copy.id })));
    if (slotError) {
      await supabase.from("lineups").delete().eq("id", copy.id);
      return fail(dbErrorKey(slotError));
    }
  }
  return ok({ id: copy.id });
}

const copyName = (name: unknown) => (typeof name === "string" ? name.trim().slice(0, 60) : "");

/** Duplicate a lineup, optionally as a template ("save as template"). */
export async function duplicateLineup(
  teamSlug: string,
  id: string,
  name: string,
  asTemplate: boolean,
): Promise<ActionResult<{ id: string }>> {
  const auth = await adminContext(teamSlug);
  if (!auth) return fail("forbidden");
  if (!uuid.safeParse(id).success || !copyName(name)) return fail("invalid");
  const supabase = await createClient();
  const result = await copyLineup(supabase, auth.team.id, id, { name: copyName(name), isTemplate: asTemplate === true, matchId: null });
  if (result.ok) done(teamSlug, auth.team.id);
  return result;
}

/** Attach a lineup to a match. A template stays a template: a copy is attached instead. */
export async function attachLineup(
  teamSlug: string,
  id: string,
  matchId: string,
  copyNameIfTemplate: string,
): Promise<ActionResult<{ id: string }>> {
  const auth = await adminContext(teamSlug);
  if (!auth) return fail("forbidden");
  if (!uuid.safeParse(id).success || !uuid.safeParse(matchId).success) return fail("invalid");
  const teamId = auth.team.id;
  const supabase = await createClient();

  const { data: lineup, error } = await supabase.from("lineups").select("id, is_template").eq("id", id).eq("team_id", teamId).maybeSingle();
  if (error) return fail(dbErrorKey(error));
  if (!lineup) return fail("notFound");

  const { error: freeError } = await freeMatch(supabase, teamId, matchId, lineup.is_template ? null : id);
  if (freeError) return fail(dbErrorKey(freeError));

  let result: ActionResult<{ id: string }>;
  if (lineup.is_template) {
    result = await copyLineup(supabase, teamId, id, { name: copyName(copyNameIfTemplate) || "—", isTemplate: false, matchId });
  } else {
    const { error: updateError } = await supabase.from("lineups").update({ match_id: matchId }).eq("id", id).eq("team_id", teamId);
    result = updateError ? fail(dbErrorKey(updateError)) : ok({ id });
  }
  if (result.ok) done(teamSlug, teamId);
  return result;
}

export async function detachLineup(teamSlug: string, id: string): Promise<ActionResult> {
  const auth = await adminContext(teamSlug);
  if (!auth) return fail("forbidden");
  if (!uuid.safeParse(id).success) return fail("invalid");
  const supabase = await createClient();
  const { error } = await supabase.from("lineups").update({ match_id: null }).eq("id", id).eq("team_id", auth.team.id);
  if (error) return fail(dbErrorKey(error));
  done(teamSlug, auth.team.id);
  return ok();
}

export async function deleteLineup(teamSlug: string, id: string): Promise<ActionResult> {
  const auth = await adminContext(teamSlug);
  if (!auth) return fail("forbidden");
  if (!uuid.safeParse(id).success) return fail("invalid");
  const supabase = await createClient();
  const { error } = await supabase.from("lineups").delete().eq("id", id).eq("team_id", auth.team.id);
  if (error) return fail(dbErrorKey(error));
  done(teamSlug, auth.team.id);
  return ok();
}
