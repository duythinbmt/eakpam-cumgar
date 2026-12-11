import type { MetadataRoute } from "next";

/** Public pages are open to search engines; admin and API routes are not. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api"] },
  };
}
