function required(name: string, value: string | undefined): string {
  if (!value) throw new Error(`Missing environment variable ${name}`);
  return value;
}

// NEXT_PUBLIC_* must be referenced literally so Next.js can inline them.
export const SUPABASE_URL = required(
  "NEXT_PUBLIC_SUPABASE_URL",
  process.env.NEXT_PUBLIC_SUPABASE_URL,
);
export const SUPABASE_PUBLISHABLE_KEY = required(
  "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
);
export const DEFAULT_TEAM_SLUG =
  process.env.NEXT_PUBLIC_DEFAULT_TEAM_SLUG ?? "eakpam-cumgar";

/** Public site origin, used for absolute links (share images, metadata). */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://eakpam-cumgar.vercel.app").replace(/\/$/, "");
