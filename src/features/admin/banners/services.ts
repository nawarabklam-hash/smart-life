import "server-only";
import { notFound } from "next/navigation";
import { isApiError } from "@/lib/api/errors";
import { apiGet } from "@/lib/api/server";
import type { ItemResponse } from "@/lib/api/types";
import { listCatalogRefs } from "@/features/admin/products/services";
import { adminLocale } from "../i18n";
import type { AdminBanner, LinkRefs, TargetRef } from "./schemas";

/* Banners (SRS §6.11): per request with the admin's token, never "use cache". */

/** GET /admin/banners: every banner in the saved order, active or not. */
export async function listBanners(token: string): Promise<AdminBanner[]> {
  const response = await apiGet<{ data: AdminBanner[] }>({ path: "/admin/banners", locale: adminLocale, token });
  return response.data;
}

/** One banner from the list (the contract has no GET by id). An unknown id renders the not-found page. */
export async function getBanner(token: string, id: number): Promise<AdminBanner> {
  const banner = (await listBanners(token)).find((item) => item.id === id);
  if (!banner) notFound();
  return banner;
}

/** The category tree and the brands, for the link menus and to name a banner's target. */
export async function listLinkRefs(token: string): Promise<LinkRefs> {
  const { categories, brands } = await listCatalogRefs(token);
  const ref = (item: { id?: number; name_ar?: string }): TargetRef => ({ id: item.id ?? 0, name_ar: item.name_ar ?? "" });
  return {
    categories: categories.map((parent) => ({ ...ref(parent), children: (parent.children ?? []).map(ref) })),
    brands: brands.map(ref),
  };
}

/**
 * GET /admin/products/{id}, for the name of a product a banner links to. A deleted product gives
 * null (the store then shows the banner without a link), so the screen can say so.
 */
export async function productName(token: string, id: number): Promise<string | null> {
  try {
    const response = await apiGet<ItemResponse<{ name_ar: string }>>({
      path: `/admin/products/${id}`,
      locale: adminLocale,
      token,
      handleNotFound: true,
    });
    return response.data.name_ar;
  } catch (error) {
    if (isApiError(error) && (error.status === 404 || error.status === 403)) return null;
    throw error;
  }
}

/**
 * The name of each banner's target (product, category or brand), keyed by banner id. A target that
 * no longer exists is null. Free links and "no link" have no entry.
 */
export async function targetNames(token: string, banners: AdminBanner[], refs: LinkRefs): Promise<Map<number, string | null>> {
  const categories = refs.categories.flatMap((parent) => [parent, ...(parent.children ?? [])]);
  const names = new Map<number, string | null>();
  await Promise.all(
    banners.map(async (banner) => {
      const id = Number(banner.link_target);
      if (!Number.isInteger(id)) return;
      if (banner.link_type === "category") names.set(banner.id, categories.find((c) => c.id === id)?.name_ar ?? null);
      if (banner.link_type === "brand") names.set(banner.id, refs.brands.find((b) => b.id === id)?.name_ar ?? null);
      if (banner.link_type === "product") names.set(banner.id, await productName(token, id));
    }),
  );
  return names;
}
