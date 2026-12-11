import "server-only";
import { isApiError } from "@/lib/api/errors";
import { apiGet } from "@/lib/api/server";
import type { ItemResponse, ListResponse } from "@/lib/api/types";
import { adminLocale } from "../i18n";
import type { AdminOptionType } from "./variants";
import { PRODUCTS_PER_PAGE, type AdminBrand, type AdminCategory, type AdminProductDetail, type AdminProductListItem, type ProductsQuery } from "./schemas";

/* Products (SRS §6.5): per request with the admin's token, never "use cache". */

const flag = (value: boolean | undefined) => (value === undefined ? undefined : value ? 1 : 0);

/** GET /admin/products: one page of the list, with the filters in the URL. */
export function listProducts(token: string, query: ProductsQuery): Promise<ListResponse<AdminProductListItem>> {
  return apiGet<ListResponse<AdminProductListItem>>({
    path: "/admin/products",
    locale: adminLocale,
    token,
    query: {
      q: query.q,
      category_id: query.category_id,
      brand_id: query.brand_id,
      is_visible: flag(query.is_visible),
      is_available: flag(query.is_available),
      pending_pricing: query.pending_pricing ? 1 : undefined,
      incomplete: query.incomplete ? 1 : undefined,
      page: query.page,
      per_page: PRODUCTS_PER_PAGE,
    },
  });
}

/** GET /admin/products/{id}: the whole product. An unknown id renders the panel's not-found page. */
export async function getProduct(token: string, id: number): Promise<AdminProductDetail> {
  const response = await apiGet<ItemResponse<AdminProductDetail>>({ path: `/admin/products/${id}`, locale: adminLocale, token });
  return response.data;
}

/**
 * The category tree and the brands, for the filters and the form. They need catalog.manage, which
 * staff and owner both have; without it the lists are empty instead of breaking the page.
 */
export async function listCatalogRefs(token: string): Promise<{ categories: AdminCategory[]; brands: AdminBrand[] }> {
  const optional = async <T,>(path: string): Promise<T[]> => {
    try {
      return (await apiGet<{ data: T[] }>({ path, locale: adminLocale, token })).data;
    } catch (error) {
      if (isApiError(error) && error.status === 403) return [];
      throw error;
    }
  };
  const [categories, brands] = await Promise.all([optional<AdminCategory>("/admin/categories"), optional<AdminBrand>("/admin/brands")]);
  return { categories, brands };
}

/** GET /admin/option-types: the types and their values, for the product's options. Empty without catalog.manage. */
export async function listOptionTypeRefs(token: string): Promise<AdminOptionType[]> {
  try {
    return (await apiGet<{ data: AdminOptionType[] }>({ path: "/admin/option-types", locale: adminLocale, token })).data;
  } catch (error) {
    if (isApiError(error) && error.status === 403) return [];
    throw error;
  }
}
