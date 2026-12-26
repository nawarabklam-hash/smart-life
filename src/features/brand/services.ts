import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { ApiError } from "@/lib/api/errors";
import { apiGet } from "@/lib/api/server";
import type { BrandPage, ItemResponse, Locale } from "@/lib/api/types";
import { CATEGORY_SORTS, parseListing, toSearchParams } from "@/lib/listing";

/**
 * GET /brands/{slug}: the brand page's name, logo and SEO texts. No token, cached 10 minutes under
 * `brand:{id}` (TD §8.2, contract x-revalidate). null for a slug the server does not know: the page
 * is then a 404. That answer has no id to tag, so it is kept one minute only.
 */
export async function getBrand(slug: string, locale: Locale): Promise<BrandPage | null> {
  "use cache";
  try {
    const response = await apiGet<ItemResponse<BrandPage>>({ path: brandPath(slug), locale, handleNotFound: true });
    cacheLife({ revalidate: 600 });
    cacheTag(`brand:${response.data.id}`);
    return response.data;
  } catch (error) {
    if (!(error instanceof ApiError && error.status === 404)) throw error;
    cacheLife({ revalidate: 60 });
    return null;
  }
}

export function brandPath(slug: string): string {
  return `/brands/${encodeURIComponent(slug)}`;
}

export function parseBrandListing(searchParams: Record<string, string | string[] | undefined>) {
  const params = toSearchParams(searchParams);
  const category = params.get("category")?.trim();
  return { ...parseListing(params, CATEGORY_SORTS), brands: [], category: category && category.length <= 255 ? category : undefined };
}
