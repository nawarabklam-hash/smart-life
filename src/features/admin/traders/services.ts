import "server-only";
import { apiGet } from "@/lib/api/server";
import type { ItemResponse, ListResponse } from "@/lib/api/types";
import { adminLocale } from "../i18n";
import { TRADERS_PER_PAGE, type AdminTraderDetail, type AdminTraderListItem, type TradersQuery } from "./schemas";

/* Traders (SRS §6.8): per request with the owner's token, never "use cache". */

/** GET /admin/traders?status=: one tab; pending comes oldest first (the server's order). */
export function listTraders(token: string, query: TradersQuery): Promise<ListResponse<AdminTraderListItem>> {
  return apiGet<ListResponse<AdminTraderListItem>>({
    path: "/admin/traders",
    locale: adminLocale,
    token,
    query: { ...query, per_page: TRADERS_PER_PAGE },
  });
}

/**
 * GET /admin/traders/{id}: shop details, history and a signed link (5 minutes) to the commercial
 * register image. An unknown id renders the not-found page.
 */
export async function getTrader(token: string, id: number): Promise<AdminTraderDetail> {
  const response = await apiGet<ItemResponse<AdminTraderDetail>>({ path: `/admin/traders/${id}`, locale: adminLocale, token });
  return response.data;
}
