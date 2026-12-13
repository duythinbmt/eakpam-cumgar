"use server";

import { type ActionResult, fail, fromZod, ok } from "@/lib/action-result";
import { splitCost } from "@/lib/billing";
import { tags } from "@/lib/cache-tags";
import { matchSheetSchema } from "@/lib/schemas/match";
import { createClient } from "@/lib/supabase/server";
import { adminContext, refresh } from "./_shared";

/**
 * Save the whole match sheet through the save_match_sheet RPC (one
 * transaction). Amounts are recomputed here with the same split algorithm as
 * the screen, so the database never trusts numbers computed in the browser.
 */
export async function saveMatchSheet(teamSlug: string, input: unknown): Promise<ActionResult<{ id: string }>> {
  const auth = await adminContext(teamSlug);
  if (!auth) return fail("forbidden");
  const parsed = matchSheetSchema.safeParse(input);
  if (!parsed.success) return fromZod(parsed.error);
  const m = parsed.data;
  const internal = m.type === "internal";

  const split = splitCost({
    total: m.totalCost,
    step: m.roundingStep,
    people: m.participants.map((p) => ({ id: p.key, override: p.override, share: p.sharePct })),
  });

  const payload = {
    id: m.id,
    team_id: auth.team.id,
    season_id: m.seasonId || null,
    played_at: `${m.playedAt}:00+07:00`, // the form works in Asia/Ho_Chi_Minh time
    type: m.type,
    opponent_name: internal ? null : m.opponentName || null,
    side_a_name: internal ? m.sideAName || null : null,
    side_b_name: internal ? m.sideBName || null : null,
    venue: m.venue || null,
    field_type: m.fieldType,
    kit_id: m.kitId || null,
    goals_for: m.goalsFor,
    goals_against: m.goalsAgainst,
    opponent_own_goals: internal ? 0 : m.opponentOwnGoals,
    total_cost: m.totalCost,
    cost_breakdown: m.breakdown ?? {},
    rounding_step: m.roundingStep,
    note: m.note || null,
    status: "final",
    lineup_id: m.lineupId ?? null,
    bank_account_id: m.bankAccountId || null,
    participants: m.participants.map((p) => ({
      id: p.id,
      player_id: p.playerId,
      guest_name: p.playerId ? null : p.guestName,
      side: internal ? p.side : null,
      goals: p.goals,
      amount_due: split.amounts[p.key] ?? 0,
      amount_overridden: p.override !== null,
      share_pct: p.override === null ? (p.sharePct ?? null) : null,
      is_paid: p.isPaid,
      is_mvp: m.mvpKey === p.key,
    })),
  };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("save_match_sheet", { p: payload });
  if (error) {
    if (error.code === "42501") return fail("forbidden");
    if (error.code === "22023") return fail("invalid");
    if (error.code === "P0002") return fail("notFound");
    console.error("save_match_sheet failed", error);
    return fail("unknown");
  }

  // The RPC attaches a lineup but never detaches one: do it when the sheet has none.
  if (!m.lineupId) {
    const { error: detachError } = await supabase
      .from("lineups")
      .update({ match_id: null })
      .eq("team_id", auth.team.id)
      .eq("match_id", data);
    if (detachError) console.error("detach lineup failed", detachError);
  }

  refresh(teamSlug, [tags.matches(auth.team.id), tags.players(auth.team.id), tags.lineups(auth.team.id)], "");
  return ok({ id: data });
}
