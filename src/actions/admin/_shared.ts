import "server-only";
import { revalidatePath, updateTag } from "next/cache";
import { requireTeamAdmin } from "@/lib/auth";

/**
 * Every admin action starts here: the signed-in user must be an admin of the
 * team (RLS in the database is still the final guard).
 */
export async function adminContext(teamSlug: string) {
  const auth = await requireTeamAdmin(teamSlug);
  return auth.ok ? auth : null;
}

/** Refresh public pages and the admin section after a write. */
export function refresh(teamSlug: string, tagList: string[], adminPath?: string) {
  for (const tag of tagList) updateTag(tag);
  revalidatePath(`/${teamSlug}`, "layout");
  if (adminPath) revalidatePath(`/admin/${teamSlug}${adminPath}`);
}
