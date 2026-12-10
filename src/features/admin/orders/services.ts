import "server-only";
import { apiGet } from "@/lib/api/server";
import type { ListResponse } from "@/lib/api/types";
import { adminLocale } from "../i18n";
import { ORDERS_PER_PAGE, type AdminOrderListItem, type OrdersQuery } from "./schemas";

/** GET /admin/orders (SRS §6.4), newest first. Per request with the admin's token: never "use cache". */
export async function listOrders(token: string, query: OrdersQuery): Promise<ListResponse<AdminOrderListItem>> {
  return apiGet<ListResponse<AdminOrderListItem>>({
    path: "/admin/orders",
    locale: adminLocale,
    token,
    query: { ...query, per_page: ORDERS_PER_PAGE },
  });
}
