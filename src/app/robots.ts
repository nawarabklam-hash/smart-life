import type { MetadataRoute } from "next";

/** Only the store is indexed. The admin panel is never crawled (CLAUDE.md, Admin panel). */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api/"] },
  };
}
