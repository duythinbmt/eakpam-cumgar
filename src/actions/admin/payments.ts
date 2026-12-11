"use server";

import { z } from "zod";
import { type ActionResult, fail, fromZod, ok } from "@/lib/action-result";
import { tags } from "@/lib/cache-tags";
import { createClient } from "@/lib/supabase/server";
import { adminContext, refresh } from "./_shared";

const schema = z.object({
  ids: z.array(z.uuid()).min(1, "required").max(200, "tooMany"),
  paid: z.boolean(),
  note: z.string().trim().max(40, "tooLong"),
});

/**
 * Mark participants paid / unpaid. Each change goes through the set_payment
 * RPC, which checks the admin rights of the participant's team and writes
 * audit_log ("payment.mark").
 */
export async function markPayments(teamSlug: string, input: unknown): Promise<ActionResult<{ count: number }>> {
  const auth = await adminContext(teamSlug);
  if (!auth) return fail("forbidden");
  const parsed = schema.safeParse(input);
  if (!parsed.success) return fromZod(parsed.error);
  const { ids, paid, note } = parsed.data;

  const supabase = await createClient();
  // Only touch participants of this team.
  const { data: own, error: ownError } = await supabase.from("match_participants").select("id").eq("team_id", auth.team.id).in("id", ids);
  if (ownError) return fail("unknown");
  if (own.length !== ids.length) return fail("notFound");

  let count = 0;
  for (const id of ids) {
    const { error } = await supabase.rpc("set_payment", { p_participant: id, p_paid: paid, p_note: note || undefined });
    if (error) {
      if (count > 0) refresh(teamSlug, [tags.matches(auth.team.id)], "/billing");
      return fail(error.code === "42501" ? "forbidden" : "partialPayment", { count: String(count) });
    }
    count++;
  }

  refresh(teamSlug, [tags.matches(auth.team.id), tags.players(auth.team.id)], "/billing");
  return ok({ count });
}
