"use server";

import { type ActionResult, dbErrorKey, fail, fromZod, ok } from "@/lib/action-result";
import { tags } from "@/lib/cache-tags";
import { announcementSchema } from "@/lib/schemas/announcement";
import { uuid } from "@/lib/schemas/common";
import { createClient } from "@/lib/supabase/server";
import { adminContext, refresh } from "./_shared";

export async function saveAnnouncement(teamSlug: string, id: string | null, input: unknown): Promise<ActionResult> {
  const auth = await adminContext(teamSlug);
  if (!auth) return fail("forbidden");
  if (id !== null && !uuid.safeParse(id).success) return fail("invalid");
  const parsed = announcementSchema.safeParse(input);
  if (!parsed.success) return fromZod(parsed.error);
  const row = { title: parsed.data.title, body: parsed.data.body || null, is_pinned: parsed.data.isPinned };

  const supabase = await createClient();
  const { error } = id
    ? await supabase.from("announcements").update(row).eq("id", id).eq("team_id", auth.team.id)
    : await supabase.from("announcements").insert({ ...row, team_id: auth.team.id });
  if (error) return fail(dbErrorKey(error));

  refresh(teamSlug, [tags.announcements(auth.team.id)], "/announcements");
  return ok();
}

export async function setAnnouncementPinned(teamSlug: string, id: string, pinned: boolean): Promise<ActionResult> {
  const auth = await adminContext(teamSlug);
  if (!auth) return fail("forbidden");
  if (!uuid.safeParse(id).success) return fail("invalid");
  const supabase = await createClient();
  const { error } = await supabase
    .from("announcements")
    .update({ is_pinned: pinned === true })
    .eq("id", id)
    .eq("team_id", auth.team.id);
  if (error) return fail(dbErrorKey(error));
  refresh(teamSlug, [tags.announcements(auth.team.id)], "/announcements");
  return ok();
}

export async function deleteAnnouncement(teamSlug: string, id: string): Promise<ActionResult> {
  const auth = await adminContext(teamSlug);
  if (!auth) return fail("forbidden");
  if (!uuid.safeParse(id).success) return fail("invalid");
  const supabase = await createClient();
  const { error } = await supabase.from("announcements").delete().eq("id", id).eq("team_id", auth.team.id);
  if (error) return fail(dbErrorKey(error));
  refresh(teamSlug, [tags.announcements(auth.team.id)], "/announcements");
  return ok();
}
