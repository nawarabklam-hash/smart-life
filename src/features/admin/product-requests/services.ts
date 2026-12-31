import "server-only";
import { requireAbilityWith } from "@/features/admin/auth/session";
import { apiGet } from "@/lib/api/server";
import { adminLocale } from "../i18n";
import { REQUESTS_PER_PAGE, type ProductRequestsPage, type RequestsQuery } from "./schemas";

/**
 * GET /admin/product-requests: one tab, newest first, per request with the admin's token (never
 * "use cache"). Needs orders.manage, checked on the server first. `canCustomers`: may open customers.
 */
export async function loadProductRequests(query: RequestsQuery) {
  const { user, data } = await requireAbilityWith("orders.manage", (token) =>
    apiGet<ProductRequestsPage>({ path: "/admin/product-requests", locale: adminLocale, token, query: { ...query, per_page: REQUESTS_PER_PAGE } }),
  );
  return { requests: await data, canCustomers: user.abilities.includes("customers.view") };
}
