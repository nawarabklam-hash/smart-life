import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { components } from "@/lib/api/schema";
import { ApiError } from "@/lib/api/errors";
import { apiGet } from "@/lib/api/server";
import type { ItemResponse, Locale } from "@/lib/api/types";
import type { PageKey } from "./keys";

export type StaticPage = components["schemas"]["StaticPage"];

/**
 * GET /pages/{key}: a static page (about, contact, warranty, terms). Cached 10 minutes under
 * `page:{key}` (TD §8.2). A hidden, empty or unsaved page is a 404 (REQ13): that returns `null`
 * here, and the route shows the not-found page.
 */
export async function getStaticPage(key: PageKey, locale: Locale): Promise<StaticPage | null> {
  "use cache";
  cacheLife({ revalidate: 600 });
  cacheTag(`page:${key}`);
  try {
    const response = await apiGet<ItemResponse<StaticPage>>({ path: `/pages/${key}`, locale, handleNotFound: true });
    return response.data;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}
