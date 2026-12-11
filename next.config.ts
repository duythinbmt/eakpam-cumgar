import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Metadata goes in <head> for every visitor, not streamed into <body>.
  // generateMetadata only reads cached data, so this costs a few ms, while a
  // separately streamed metadata boundary made React reveal the page content
  // ~300 ms later (it throttles successive Suspense reveals).
  htmlLimitedBots: /.*/,
  images: {
    // Team logos, player photos and kit photos from Supabase Storage. Uploads get
    // a fresh random file name, so optimised copies can be cached for a long time.
    remotePatterns: process.env.NEXT_PUBLIC_SUPABASE_URL
      ? [new URL(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/team-assets/**`)]
      : [],
    minimumCacheTTL: 2678400, // 31 days
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // Web Share and clipboard stay allowed; nothing here needs the rest.
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
        ],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

// Picks up src/i18n/request.ts (locale from the NEXT_LOCALE cookie, no i18n routing).
const withNextIntl = createNextIntlPlugin();
export default withNextIntl(nextConfig);
