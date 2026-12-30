import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { getSitemapData } from "@/features/seo/services";
import { routing } from "@/i18n/routing";
import type { SitemapData } from "@/lib/api/types";
import { env } from "@/lib/env";
import { links } from "@/lib/links";
import { localePath } from "@/lib/seo";

/**
 * /sitemap.xml (TD §8.2, SRS §7.3): every public store page in Arabic and English, each entry with
 * its hreflang alternates (ar, en, and x-default on the Arabic one). Addresses come from
 * NEXT_PUBLIC_SITE_URL through `localePath`, the canonical links' own builder, so a page's canonical
 * and its sitemap address are the same string.
 * - Listed: the home, all products, the offers, the best sellers, all categories, each category, brand and product, and the static pages.
 *   Never: search, cart, checkout, account, sign-in, filtered lists, hidden products (the server
 *   leaves them out), the admin.
 * - SITE_INDEXING not "on" (staging, local): an empty sitemap (robots.txt disallows everything).
 * - GET /sitemap failed: the fixed pages only, never an error.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Built per request (the API data itself is cached an hour), so a fallback after a failed call is
  // never frozen into the build.
  await connection();
  if (env.SITE_INDEXING !== "on") return [];

  const fixed = [links.home(), links.products(), links.offers(), links.bestSellers(), links.categories()].flatMap((path) => entries(path));
  const data = await getSitemapData().catch((error: unknown) => {
    console.error("sitemap: GET /sitemap failed, listing the fixed pages only.", error instanceof Error ? error.message : error);
    return null;
  });
  if (!data) return fixed;

  return [
    ...fixed,
    ...fromApi(data.categories, links.category),
    ...fromApi(data.brands, links.brand),
    ...fromApi(data.products, links.product),
    ...fromApi(data.pages, links.page),
  ];
}

function fromApi(list: SitemapData["products"], path: (slug: string) => string): MetadataRoute.Sitemap {
  return list.flatMap((item) => entries(path(item.slug), item.updated_at));
}

/** One page: an entry per language, each pointing at all the versions (and x-default: Arabic). */
function entries(path: string, updatedAt?: string): MetadataRoute.Sitemap {
  const url = (locale: (typeof routing.locales)[number]) => new URL(localePath(locale, path), env.NEXT_PUBLIC_SITE_URL).toString();
  const languages = {
    ...Object.fromEntries(routing.locales.map((locale) => [locale, url(locale)])),
    "x-default": url(routing.defaultLocale),
  };
  return routing.locales.map((locale) => ({
    url: url(locale),
    ...(updatedAt ? { lastModified: updatedAt } : {}),
    alternates: { languages },
  }));
}
