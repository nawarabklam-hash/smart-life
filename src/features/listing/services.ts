import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { getWholesaleToken } from "@/features/account/session";
import { ApiError } from "@/lib/api/errors";
import type { Query } from "@/lib/api/query";
import { apiGet } from "@/lib/api/server";
import type { Facets, ItemResponse, ListResponse, Locale, ProductCard } from "@/lib/api/types";

/*
 * Product lists and their filters (category and search pages), the same way as the product page
 * (CLAUDE.md, Rendering and caching): visitors and customers read the cached retail list, fetched
 * without a token; an approved trader's list is fetched per request with their token and never
 * cached (wholesale prices never enter the cache).
 */

export type ProductList = ListResponse<ProductCard>;

/** What a list's cache entry is tagged with, besides each product on it, and how long it lives. */
export type ListCache = { tags: string[]; seconds: number };

/** The API's per-minute limit (429). */
type Throttled = { throttled: true };

/**
 * An error loses its class and status on its way out of a "use cache" function, so the limit leaves
 * as a value, kept two seconds at most (the shortest cacheLife wins). Other errors are thrown.
 */
function throttledOrThrow(error: unknown): Throttled {
  if (!(error instanceof ApiError && error.status === 429)) throw error;
  cacheLife({ stale: 0, revalidate: 1, expire: 2 });
  return { throttled: true };
}

/** Back to the ApiError the callers know (the search page says "try again shortly"). */
function orThrottledError<T extends object>(result: T | Throttled): T {
  if ("throttled" in result) throw new ApiError(429, null);
  return result;
}

/**
 * One page of a list, retail. Tagged with the page's own tags (`category:{id}`), each product shown
 * (`product:{id}`: a price or picture changed) and `exchange-rate` (every pound amount follows it).
 */
async function cachedProducts(path: string, locale: Locale, query: Query, cache: ListCache): Promise<ProductList | Throttled> {
  "use cache";
  cacheLife({ revalidate: cache.seconds });
  try {
    const response = await apiGet<ProductList>({ path, locale, query });
    cacheTag(...cache.tags, "exchange-rate", ...response.data.map((product) => `product:${product.id}`));
    return response;
  } catch (error) {
    return throttledOrThrow(error);
  }
}

/** The filters' choices and counts, retail. Dollar ranges only, so the rate does not touch them. */
async function cachedFacets(path: string, locale: Locale, query: Query, cache: ListCache): Promise<Facets | Throttled> {
  "use cache";
  cacheLife({ revalidate: cache.seconds });
  cacheTag(...cache.tags);
  try {
    const response = await apiGet<ItemResponse<Facets>>({ path, locale, query });
    return response.data;
  } catch (error) {
    return throttledOrThrow(error);
  }
}

/**
 * A list as the visitor should see it. Reads cookies, so it runs per request (inside <Suspense>).
 * A trader token the server no longer accepts falls back to the retail list.
 */
export async function getProductsForVisitor(path: string, locale: Locale, query: Query, cache: ListCache): Promise<ProductList> {
  const token = await getWholesaleToken();
  if (token) {
    try {
      return await apiGet<ProductList>({ path, locale, query, token });
    } catch (error) {
      if (!(error instanceof ApiError && error.status === 401)) throw error;
    }
  }
  return orThrottledError(await cachedProducts(path, locale, query, cache));
}

/** The facets as the visitor should see them: a trader's price range is in wholesale prices. */
export async function getFacetsForVisitor(path: string, locale: Locale, query: Query, cache: ListCache): Promise<Facets> {
  const token = await getWholesaleToken();
  if (token) {
    try {
      const response = await apiGet<ItemResponse<Facets>>({ path, locale, query, token });
      return response.data;
    } catch (error) {
      if (!(error instanceof ApiError && error.status === 401)) throw error;
    }
  }
  return orThrottledError(await cachedFacets(path, locale, query, cache));
}

/** The facets query: the list's filters, without the sort and the page (the contract takes neither). */
export function facetsQuery(query: Query): Query {
  return Object.fromEntries(Object.entries(query).filter(([key]) => key !== "sort" && key !== "page" && key !== "per_page"));
}
