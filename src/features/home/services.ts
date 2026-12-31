import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { getWholesaleToken } from "@/features/account/session";
import { ApiError } from "@/lib/api/errors";
import { apiGet } from "@/lib/api/server";
import type { Home, ItemResponse, Locale } from "@/lib/api/types";

/**
 * GET /home, retail (SRS §2.7): banners, main categories, brands, offers, best sellers, featured, a few products per
 * main category and the 12 newest. No
 * token, cached 10 minutes under `home` (the backend sends it when any of these change, a banner's
 * schedule included), `exchange-rate` (pound prices) and each product shown (`product:{id}`).
 */
async function cachedHome(locale: Locale): Promise<Home> {
  "use cache";
  cacheLife({ revalidate: 600 });
  const response = await apiGet<ItemResponse<Home>>({ path: "/home", locale });
  const { offers = [], best_sellers = [], featured, category_sections = [], latest } = response.data;
  const products = [...offers, ...best_sellers, ...featured, ...category_sections.flatMap((section) => section.products), ...latest];
  cacheTag("home", "exchange-rate", ...new Set(products.map((product) => `product:${product.id}`)));
  return response.data;
}

/**
 * The home page's data as this visitor should see it: an approved trader's (wholesale prices) per
 * request with their token, never cached; everyone else the cached retail copy. Reads cookies, so
 * it runs inside <Suspense>. A trader token the server no longer accepts falls back to retail.
 */
export async function getHomeForVisitor(locale: Locale): Promise<Home> {
  const token = await getWholesaleToken();
  if (token) {
    try {
      return (await apiGet<ItemResponse<Home>>({ path: "/home", locale, token })).data;
    } catch (error) {
      if (!(error instanceof ApiError && error.status === 401)) throw error;
    }
  }
  return cachedHome(locale);
}
