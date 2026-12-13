import "server-only";
import type { components } from "@/lib/api/schema";
import { apiGet } from "@/lib/api/server";
import type { ItemResponse } from "@/lib/api/types";
import { adminLocale } from "../i18n";
import type { PeriodQuery } from "./schemas";

export type Dashboard = components["schemas"]["Dashboard"];

/**
 * GET /admin/dashboard (SRS §6.2). Per request with the admin's token: never "use cache".
 * `sales` is null without `dashboard.sales`, `pending.traders_pending` null without `traders.manage`.
 */
export async function getDashboard(token: string, period: PeriodQuery): Promise<Dashboard> {
  const response = await apiGet<ItemResponse<Dashboard>>({
    path: "/admin/dashboard",
    locale: adminLocale,
    token,
    query: period,
  });
  return response.data;
}

export type RecentOrder = components["schemas"]["AdminOrderListItem"];

/** GET /admin/orders?per_page=5: the five newest orders for the home page (same ability as the dashboard). */
export async function listRecentOrders(token: string): Promise<RecentOrder[]> {
  const response = await apiGet<{ data: RecentOrder[] }>({ path: "/admin/orders", locale: adminLocale, token, query: { per_page: 5 } });
  return response.data;
}
