"use server";

import { type ActionResult, dbErrorKey, fail, fromZod, ok } from "@/lib/action-result";
import { tags } from "@/lib/cache-tags";
import { bankAccountSchema } from "@/lib/schemas/bank-account";
import { uuid } from "@/lib/schemas/common";
import { createClient } from "@/lib/supabase/server";
import { adminContext, refresh } from "./_shared";

/** Public pages read the accounts with the team (team tag); the billing pages show them per match. */
const refreshAccounts = (teamSlug: string, teamId: string) => refresh(teamSlug, [tags.team(teamSlug), tags.matches(teamId)], "/settings");

/** Add or edit a receiving account. The team's first account becomes the default. */
export async function saveBankAccount(teamSlug: string, input: unknown): Promise<ActionResult<{ id: string }>> {
  const auth = await adminContext(teamSlug);
  if (!auth) return fail("forbidden");
  const parsed = bankAccountSchema.safeParse(input);
  if (!parsed.success) return fromZod(parsed.error);
  const v = parsed.data;
  const values = { label: v.label || null, bin: v.bin, account_no: v.accountNo, account_name: v.accountName || null };

  const supabase = await createClient();
  if (v.id) {
    const { error } = await supabase.from("bank_accounts").update(values).eq("id", v.id).eq("team_id", auth.team.id);
    if (error) return fail(dbErrorKey(error));
    refreshAccounts(teamSlug, auth.team.id);
    return ok({ id: v.id });
  }

  const { count, error: countError } = await supabase.from("bank_accounts").select("id", { count: "exact", head: true }).eq("team_id", auth.team.id);
  if (countError) return fail(dbErrorKey(countError));
  const { data, error } = await supabase
    .from("bank_accounts")
    .insert({ ...values, team_id: auth.team.id, is_default: (count ?? 0) === 0 })
    .select("id")
    .single();
  if (error) return fail(dbErrorKey(error));
  refreshAccounts(teamSlug, auth.team.id);
  return ok({ id: data.id });
}

export async function setDefaultBankAccount(teamSlug: string, id: unknown): Promise<ActionResult> {
  const auth = await adminContext(teamSlug);
  if (!auth) return fail("forbidden");
  const parsed = uuid.safeParse(id);
  if (!parsed.success) return fail("invalid");

  const supabase = await createClient();
  const { data: own } = await supabase.from("bank_accounts").select("id").eq("id", parsed.data).eq("team_id", auth.team.id).maybeSingle();
  if (!own) return fail("notFound");
  const { error } = await supabase.rpc("set_default_bank_account", { p_account: parsed.data });
  if (error) return fail(dbErrorKey(error));
  refreshAccounts(teamSlug, auth.team.id);
  return ok();
}

/**
 * Delete an account. Matches that used it fall back to the default account.
 * The default can only go when it is the last one (pick another default first).
 */
export async function deleteBankAccount(teamSlug: string, id: unknown): Promise<ActionResult> {
  const auth = await adminContext(teamSlug);
  if (!auth) return fail("forbidden");
  const parsed = uuid.safeParse(id);
  if (!parsed.success) return fail("invalid");

  const supabase = await createClient();
  const { data: accounts, error: listError } = await supabase.from("bank_accounts").select("id, is_default").eq("team_id", auth.team.id);
  if (listError) return fail(dbErrorKey(listError));
  const target = accounts.find((a) => a.id === parsed.data);
  if (!target) return fail("notFound");
  if (target.is_default && accounts.length > 1) return fail("defaultAccount");

  const { error } = await supabase.from("bank_accounts").delete().eq("id", parsed.data).eq("team_id", auth.team.id);
  if (error) return fail(dbErrorKey(error));
  refreshAccounts(teamSlug, auth.team.id);
  return ok();
}
