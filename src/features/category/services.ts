import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { ApiError } from "@/lib/api/errors";
import { apiGet } from "@/lib/api/server";
import type { CategoryPage, ItemResponse, Locale } from "@/lib/api/types";

/**
 * GET /categories/{slug}: the category page's name, trail, sub-categories and SEO texts. No token,
 * cached 10 minutes under `category:{id}` (TD §8.2, contract x-revalidate). null for a slug the
 * server does not know (or a sub-category under a hidden parent): the page is then a 404. That
 * answer has no id to tag, so it is kept one minute only.
 */
export async function getCategory(slug: string, locale: Locale): Promise<CategoryPage | null> {
  "use cache";
  try {
    const response = await apiGet<ItemResponse<CategoryPage>>({ path: categoryPath(slug), locale, handleNotFound: true });
    cacheLife({ revalidate: 600 });
    cacheTag(`category:${response.data.id}`);
    return response.data;
  } catch (error) {
    if (!(error instanceof ApiError && error.status === 404)) throw error;
    cacheLife({ revalidate: 60 });
    return null;
  }
}

export function categoryPath(slug: string): string {
  return `/categories/${encodeURIComponent(slug)}`;
}
