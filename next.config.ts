import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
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
