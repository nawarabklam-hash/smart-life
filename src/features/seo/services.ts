import "server-only";
import { cacheLife } from "next/cache";
import { routing } from "@/i18n/routing";
import { apiGet } from "@/lib/api/server";
import type { ItemResponse, SitemapData } from "@/lib/api/types";

/**
 * GET /sitemap (TD §8.2): the slugs of the public products, categories, brands and pages, the same
 * in both languages. No token; cached one hour, so a new product reaches the sitemap within the
 * hour. A failed call throws and is not cached: the caller falls back to the fixed pages.
 */
export async function getSitemapData(): Promise<SitemapData> {
  "use cache";
  cacheLife("hours");
  const response = await apiGet<ItemResponse<SitemapData>>({ path: "/sitemap", locale: routing.defaultLocale });
  return response.data;
}
