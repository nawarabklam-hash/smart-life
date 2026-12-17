import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { getWholesaleToken } from "@/features/account/session";
import { ApiError } from "@/lib/api/errors";
import { apiGet } from "@/lib/api/server";
import type { CategorySummary, ItemResponse, Locale, ProductDetail } from "@/lib/api/types";

/**
 * What GET /products/{slug} gave:
 * - `found`: the product.
 * - `unavailable`: hidden or not publishable (404 PRODUCT_UNAVAILABLE, SRS §2.3): the server's
 *   message and, when sent, the category to link to. The page shows it with noindex.
 * - `missing`: the link never existed (404 NOT_FOUND): the not-found page.
 */
export type ProductResult =
  | { status: "found"; product: ProductDetail }
  | { status: "unavailable"; message: string; category: Pick<CategorySummary, "slug" | "name"> | null }
  | { status: "missing" };

/**
 * The retail product page, without a token (CLAUDE.md, Rendering and caching): cached 10 minutes
 * under `product:{id}` (TD §8.2) and `exchange-rate` (every SYP price follows the rate, FX1).
 * An unavailable or missing slug has no id to tag, so it is kept one minute only: a product the
 * owner shows again appears soon.
 */
export async function getProduct(slug: string, locale: Locale): Promise<ProductResult> {
  "use cache";
  try {
    const response = await apiGet<ItemResponse<ProductDetail>>({ path: `/products/${encodeURIComponent(slug)}`, locale, handleNotFound: true });
    cacheLife({ revalidate: 600 });
    cacheTag(`product:${response.data.id}`, "exchange-rate");
    return { status: "found", product: response.data };
  } catch (error) {
    const result = notFoundResult(error);
    if (!result) throw error;
    cacheLife({ revalidate: 60 });
    return result;
  }
}

/**
 * The product for the signed-in approved trader, per request with their token (wholesale prices
 * never enter the cache). A token the server no longer accepts falls back to the retail page.
 */
async function getProductWithToken(slug: string, locale: Locale, token: string): Promise<ProductResult> {
  try {
    const response = await apiGet<ItemResponse<ProductDetail>>({
      path: `/products/${encodeURIComponent(slug)}`,
      locale,
      token,
      handleNotFound: true,
    });
    return { status: "found", product: response.data };
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return getProduct(slug, locale);
    const result = notFoundResult(error);
    if (!result) throw error;
    return result;
  }
}

/**
 * The product as the visitor should see it: the wholesale path (`sl_tier`) with the token, anyone
 * else the cached retail data. Reads cookies, so it runs per request (inside <Suspense>).
 */
export async function getProductForVisitor(slug: string, locale: Locale): Promise<ProductResult> {
  const token = await getWholesaleToken();
  return token ? getProductWithToken(slug, locale, token) : getProduct(slug, locale);
}

function notFoundResult(error: unknown): ProductResult | null {
  if (!(error instanceof ApiError) || error.status !== 404) return null;
  if (error.code !== "PRODUCT_UNAVAILABLE") return { status: "missing" };
  return { status: "unavailable", message: error.message, category: categoryOf(error.details.category) };
}

/** `details.category` of PRODUCT_UNAVAILABLE, kept only when it has a slug and a name. */
function categoryOf(value: unknown): Pick<CategorySummary, "slug" | "name"> | null {
  if (typeof value !== "object" || value === null) return null;
  const { slug, name } = value as Record<string, unknown>;
  return typeof slug === "string" && typeof name === "string" ? { slug, name } : null;
}
