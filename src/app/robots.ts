import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { routing } from "@/i18n/routing";
import { env } from "@/lib/env";

/** Store paths that are never crawled, in each language: private, per visitor, or endless (search). */
const PRIVATE = ["/cart", "/checkout", "/account", "/auth", "/search"];

/**
 * robots.txt. The admin panel and our API are never crawled (CLAUDE.md, Admin panel).
 * - The real store (SITE_INDEXING=on): the catalog is open; cart, checkout, account, sign-in and
 *   search are not; the sitemap's address.
 * - Anywhere else (staging, local): everything is disallowed and there is no sitemap, so a test copy
 *   is never indexed next to the real store.
 * Read per request, not at build time: one build can run on staging and on the real store.
 */
export default async function robots(): Promise<MetadataRoute.Robots> {
  await connection();
  if (env.SITE_INDEXING !== "on") return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/api/", ...routing.locales.flatMap((locale) => PRIVATE.map((path) => `/${locale}${path}`))],
    },
    sitemap: new URL("/sitemap.xml", env.NEXT_PUBLIC_SITE_URL).toString(),
  };
}
