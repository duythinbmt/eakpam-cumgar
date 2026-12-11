"use server";

import { z } from "zod";
import { type ActionResult, dbErrorKey, fail, fromZod, ok } from "@/lib/action-result";
import { tags } from "@/lib/cache-tags";
import { uuid } from "@/lib/schemas/common";
import { MAX_IMPORT_ROWS, playerSchema, playerToRow } from "@/lib/schemas/player";
import { todayInTeamZone } from "@/lib/server-dates";
import { createClient } from "@/lib/supabase/server";
import { adminContext, refresh } from "./_shared";

export async function savePlayer(
  teamSlug: string,
  id: string | null,
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  const auth = await adminContext(teamSlug);
  if (!auth) return fail("forbidden");
  if (id !== null && !uuid.safeParse(id).success) return fail("invalid");
  const parsed = playerSchema.safeParse(input);
  if (!parsed.success) return fromZod(parsed.error);

  const row = playerToRow(parsed.data);
  // Keep left_on consistent with the status.
  const leftOn = row.status === "left" ? todayInTeamZone() : null;

  const supabase = await createClient();
  if (id) {
    const { data: current } = await supabase
      .from("players")
      .select("status, left_on")
      .eq("id", id)
      .eq("team_id", auth.team.id)
      .maybeSingle();
    if (!current) return fail("notFound");
    const { error } = await supabase
      .from("players")
      .update({ ...row, left_on: row.status === "left" ? (current.left_on ?? leftOn) : null })
      .eq("id", id)
      .eq("team_id", auth.team.id);
    if (error) return fail(dbErrorKey(error));
    refresh(teamSlug, [tags.players(auth.team.id)], "/players");
    return ok({ id });
  }

  const { data, error } = await supabase
    .from("players")
    .insert({ ...row, left_on: leftOn, team_id: auth.team.id })
    .select("id")
    .single();
  if (error) return fail(dbErrorKey(error));
  refresh(teamSlug, [tags.players(auth.team.id)], "/players");
  return ok({ id: data.id });
}

/** "Rời đội": keep the player and their history, free the jersey number. */
export async function markPlayerLeft(teamSlug: string, id: string): Promise<ActionResult> {
  const auth = await adminContext(teamSlug);
  if (!auth) return fail("forbidden");
  if (!uuid.safeParse(id).success) return fail("invalid");

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("players")
    .update({ status: "left", left_on: todayInTeamZone() })
    .eq("id", id)
    .eq("team_id", auth.team.id)
    .select("id");
  if (error) return fail(dbErrorKey(error));
  if (!data?.length) return fail("notFound");

  refresh(teamSlug, [tags.players(auth.team.id)], "/players");
  return ok();
}

/** Hard delete, only for players who never played a match. */
export async function deletePlayer(teamSlug: string, id: string): Promise<ActionResult> {
  const auth = await adminContext(teamSlug);
  if (!auth) return fail("forbidden");
  if (!uuid.safeParse(id).success) return fail("invalid");

  const supabase = await createClient();
  const { count, error: countError } = await supabase
    .from("match_participants")
    .select("id", { count: "exact", head: true })
    .eq("player_id", id);
  if (countError) return fail(dbErrorKey(countError));
  if ((count ?? 0) > 0) return fail("playerHasMatches");

  const { data: player } = await supabase
    .from("players")
    .select("avatar_path")
    .eq("id", id)
    .eq("team_id", auth.team.id)
    .maybeSingle();
  if (!player) return fail("notFound");

  // The foreign key (on delete restrict) still blocks deletion if a match
  // sneaks in between the check and the delete.
  const { error } = await supabase.from("players").delete().eq("id", id).eq("team_id", auth.team.id);
  if (error) return fail(error.code === "23503" ? "playerHasMatches" : dbErrorKey(error));
  if (player.avatar_path) await supabase.storage.from("team-assets").remove([player.avatar_path]);

  refresh(teamSlug, [tags.players(auth.team.id)], "/players");
  return ok();
}

export async function setPlayerAvatar(teamSlug: string, id: string, path: string | null): Promise<ActionResult> {
  const auth = await adminContext(teamSlug);
  if (!auth) return fail("forbidden");
  if (!uuid.safeParse(id).success) return fail("invalid");
  if (path !== null && (!path.startsWith(`${auth.team.id}/players/`) || path.includes(".."))) {
    return fail("invalid");
  }

  const supabase = await createClient();
  const { data: before } = await supabase
    .from("players")
    .select("avatar_path")
    .eq("id", id)
    .eq("team_id", auth.team.id)
    .maybeSingle();
  if (!before) return fail("notFound");
  const { error } = await supabase.from("players").update({ avatar_path: path }).eq("id", id).eq("team_id", auth.team.id);
  if (error) return fail(dbErrorKey(error));
  if (before.avatar_path && before.avatar_path !== path) {
    await supabase.storage.from("team-assets").remove([before.avatar_path]);
  }

  refresh(teamSlug, [tags.players(auth.team.id)], "/players");
  return ok();
}

/** Bulk import: all rows are re-validated here and inserted in one statement (all or nothing). */
export async function importPlayers(teamSlug: string, rows: unknown): Promise<ActionResult<{ count: number }>> {
  const auth = await adminContext(teamSlug);
  if (!auth) return fail("forbidden");
  const parsed = z.array(playerSchema).min(1, "required").max(MAX_IMPORT_ROWS, "tooMany").safeParse(rows);
  if (!parsed.success) return fromZod(parsed.error);

  const numbers = parsed.data.map((r) => r.jerseyNumber).filter((n): n is number => n !== null);
  if (new Set(numbers).size !== numbers.length) return fail("jerseyDuplicateInPaste");

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("players")
    .insert(parsed.data.map((v) => ({ ...playerToRow(v), team_id: auth.team.id })))
    .select("id");
  if (error) return fail(dbErrorKey(error));

  refresh(teamSlug, [tags.players(auth.team.id)], "/players");
  return ok({ count: data.length });
}
