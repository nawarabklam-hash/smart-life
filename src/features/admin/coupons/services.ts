import "server-only";
import { isApiError } from "@/lib/api/errors";
import { apiGet } from "@/lib/api/server";
import type { ItemResponse, ListResponse } from "@/lib/api/types";
import { adminLocale } from "../i18n";
import { COUPONS_PER_PAGE, type AdminCategory, type Coupon, type CouponUsage, type CouponsQuery } from "./schemas";

/* Coupons (SRS §6.9): per request with the owner's token, never "use cache". */

/** GET /admin/coupons */
export function listCoupons(token: string, query: CouponsQuery): Promise<ListResponse<Coupon>> {
  return apiGet<ListResponse<Coupon>>({
    path: "/admin/coupons",
    locale: adminLocale,
    token,
    query: {
      q: query.q,
      is_active: query.is_active === undefined ? undefined : query.is_active ? 1 : 0,
      page: query.page,
      per_page: COUPONS_PER_PAGE,
    },
  });
}

/** GET /admin/coupons/{id}: an unknown id is a 404, which renders the panel's not-found page. */
export async function getCoupon(token: string, id: number): Promise<Coupon> {
  const response = await apiGet<ItemResponse<Coupon>>({ path: `/admin/coupons/${id}`, locale: adminLocale, token });
  return response.data;
}

/** GET /admin/coupons/{id}/usages: the orders that used it, with their statuses (SRS §6.9). */
export function listCouponUsages(token: string, id: number, page: number): Promise<ListResponse<CouponUsage>> {
  return apiGet<ListResponse<CouponUsage>>({
    path: `/admin/coupons/${id}/usages`,
    locale: adminLocale,
    token,
    query: { page, per_page: COUPONS_PER_PAGE },
  });
}

/**
 * GET /admin/categories: the two-level tree, for a coupon limited to one category (SRS §5.3).
 * It needs catalog.manage. Without it the list is empty and the server refuses a category scope.
 */
export async function listCategories(token: string): Promise<AdminCategory[]> {
  try {
    const response = await apiGet<{ data: AdminCategory[] }>({ path: "/admin/categories", locale: adminLocale, token });
    return response.data;
  } catch (error) {
    if (isApiError(error) && error.status === 403) return [];
    throw error;
  }
}
