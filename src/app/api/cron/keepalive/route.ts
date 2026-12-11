import { isAuthorizedCron } from "@/lib/cron-auth";
import { createPublicClient } from "@/lib/supabase/public";

/**
 * Keeps the free Supabase project from pausing after a week without traffic.
 * Called by Vercel Cron (see vercel.json) with the CRON_SECRET bearer token;
 * runs one tiny read. Reading the request headers makes this route dynamic.
 */
export async function GET(request: Request) {
  if (!isAuthorizedCron(request.headers.get("authorization"), process.env.CRON_SECRET)) {
    return Response.json({ ok: false }, { status: 401 });
  }

  const { error } = await createPublicClient().from("teams").select("id").limit(1);
  if (error) {
    console.error("[cron/keepalive]", error.message);
    return Response.json({ ok: false, error: "database" }, { status: 503 });
  }
  return Response.json({ ok: true, at: new Date().toISOString() });
}
