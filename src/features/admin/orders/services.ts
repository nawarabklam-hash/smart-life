import "server-only";
import { apiGet } from "@/lib/api/server";
import type { ItemResponse, ListResponse } from "@/lib/api/types";
import { adminLocale } from "../i18n";
import { ORDERS_PER_PAGE, type AdminOrderDetail, type AdminOrderListItem, type OrdersQuery } from "./schemas";

/** GET /admin/orders (SRS §6.4), newest first. Per request with the admin's token: never "use cache". */
export async function listOrders(token: string, query: OrdersQuery): Promise<ListResponse<AdminOrderListItem>> {
  return apiGet<ListResponse<AdminOrderListItem>>({
    path: "/admin/orders",
    locale: adminLocale,
    token,
    // The contract's array name: status[] (REQ7), like brand[] in the store.
    query: { ...query, status: undefined, "status[]": query.status, per_page: ORDERS_PER_PAGE },
  });
}

/**
 * GET /admin/orders/{id} (SRS §6.4): the whole order page in one call. Per request, never cached.
 * An unknown id is a 404, which renders the panel's not-found page.
 */
export async function getOrder(token: string, id: number): Promise<AdminOrderDetail> {
  const response = await apiGet<ItemResponse<AdminOrderDetail>>({
    path: `/admin/orders/${id}`,
    locale: adminLocale,
    token,
  });
  return response.data;
}
