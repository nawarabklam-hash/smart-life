import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { getWholesaleToken } from "@/features/account/session";
import { ApiError } from "@/lib/api/errors";
import { apiGet } from "@/lib/api/server";
import type { components } from "@/lib/api/schema";
import type { CategorySummary, Home, ItemResponse, Locale, ProductCard } from "@/lib/api/types";

/** A customer review the owner added in the panel: a picture, a text, or both. TEMPORARY, like HomeData. */
export type Testimonial = { id: number; name: string | null; text: string | null; image: components["schemas"]["Image"] | null };

/**
 * TEMPORARY: the fields of BACKEND_REQUESTS.md, items 3, 4 and 7, until openapi.yaml has them (then: `Home`).
 * Optional, so an API without them simply shows no such section.
 */
export type HomeData = Home & {
  offers?: ProductCard[];
  best_sellers?: ProductCard[];
  category_sections?: { category: CategorySummary; products: ProductCard[] }[];
  testimonials?: Testimonial[];
};

/**
 * GET /home, retail (SRS §2.7): banners, main categories, brands, offers, best sellers, featured, a few products per
 * main category and the 12 newest. No
 * token, cached 10 minutes under `home` (the backend sends it when any of these change, a banner's
 * schedule included), `exchange-rate` (pound prices) and each product shown (`product:{id}`).
 */
async function cachedHome(locale: Locale): Promise<HomeData> {
  "use cache";
  cacheLife({ revalidate: 600 });
  const response = await apiGet<ItemResponse<HomeData>>({ path: "/home", locale });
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
export async function getHomeForVisitor(locale: Locale): Promise<HomeData> {
  const token = await getWholesaleToken();
  if (token) {
    try {
      return (await apiGet<ItemResponse<HomeData>>({ path: "/home", locale, token })).data;
    } catch (error) {
      if (!(error instanceof ApiError && error.status === 401)) throw error;
    }
  }
  return cachedHome(locale);
}
