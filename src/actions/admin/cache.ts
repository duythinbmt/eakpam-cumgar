"use server";

import { type ActionResult, fail, ok } from "@/lib/action-result";
import { tags } from "@/lib/cache-tags";
import { adminContext, refresh } from "./_shared";

/**
 * Drop every cached public read for this team. Needed after changing data
 * outside the app (Supabase SQL Editor, seed scripts), which cannot call
 * updateTag by themselves.
 */
export async function refreshPublicPages(teamSlug: string): Promise<ActionResult> {
  const auth = await adminContext(teamSlug);
  if (!auth) return fail("forbidden");
  const id = auth.team.id;
  refresh(teamSlug, [tags.team(teamSlug), tags.players(id), tags.seasons(id), tags.announcements(id), tags.matches(id), tags.lineups(id), tags.kits(id)], "");
  return ok();
}
