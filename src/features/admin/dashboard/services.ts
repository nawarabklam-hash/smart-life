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

/**
 * GET /admin/orders?status[]=…&from=&to=&per_page=1: how many orders of the period are in these
 * statuses (its meta.total). A count from the API, never worked out on the client.
 */
export async function countOrders(token: string, statuses: string[], from: string, to: string): Promise<number> {
  const response = await apiGet<{ meta: { total: number } }>({
    path: "/admin/orders",
    locale: adminLocale,
    token,
    query: { "status[]": statuses, from, to, per_page: 1 },
  });
  return response.meta.total;
}
