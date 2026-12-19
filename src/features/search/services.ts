import "server-only";
import { facetsQuery, getFacetsForVisitor, getProductsForVisitor, type ProductList } from "@/features/listing/services";
import { ApiError } from "@/lib/api/errors";
import type { Query } from "@/lib/api/query";
import type { Facets, Locale } from "@/lib/api/types";

/** The contract's `q`: 2 to 100 characters. */
export const QUERY_MIN = 2;
export const QUERY_MAX = 100;

export type SearchResult = { status: "found"; list: ProductList; facets: Facets } | { status: "throttled" };

/**
 * GET /search and /search/facets for one query. Results have no page tag of their own: each product
 * shown and the exchange rate tag them, and they live 5 minutes, so a new product turns up soon.
 * 429 (the API's per-minute limit): "try again shortly", never retried in a loop (CLAUDE.md, Errors).
 */
export async function searchProducts(q: string, locale: Locale, query: Query): Promise<SearchResult> {
  const cache = { tags: [], seconds: 300 };
  const withQ = { ...query, q };
  try {
    const [list, facets] = await Promise.all([
      getProductsForVisitor("/search", locale, withQ, cache),
      getFacetsForVisitor("/search/facets", locale, facetsQuery(withQ), cache),
    ]);
    return { status: "found", list, facets };
  } catch (error) {
    if (error instanceof ApiError && error.status === 429) return { status: "throttled" };
    throw error;
  }
}
