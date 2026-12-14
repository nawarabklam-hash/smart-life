import "server-only";
import { isApiError } from "@/lib/api/errors";
import { apiGet } from "@/lib/api/server";
import type { ItemResponse, ListResponse } from "@/lib/api/types";
import { adminLocale } from "../i18n";
import {
  CUSTOMERS_PER_PAGE,
  type AdminCustomerDetail,
  type AdminCustomerListItem,
  type AdminGovernorate,
  type AdminOrderListItem,
  type CustomersQuery,
} from "./schemas";

/* Customers (SRS §6.7): per request with the admin's token, never "use cache". */

/** GET /admin/customers: customers and traders, with search, type and status filters. */
export function listCustomers(token: string, query: CustomersQuery): Promise<ListResponse<AdminCustomerListItem>> {
  return apiGet<ListResponse<AdminCustomerListItem>>({
    path: "/admin/customers",
    locale: adminLocale,
    token,
    query: { ...query, per_page: CUSTOMERS_PER_PAGE },
  });
}

/** How many accounts match (GET /admin/customers, per_page 1, its meta.total): a count from the API. */
export async function countCustomers(token: string, query: Partial<CustomersQuery> = {}): Promise<number> {
  const response = await apiGet<ListResponse<AdminCustomerListItem>>({
    path: "/admin/customers",
    locale: adminLocale,
    token,
    query: { ...query, page: 1, per_page: 1 },
  });
  return response.meta.total;
}

/** How many traders hold a status (GET /admin/traders?status=, per_page 1, its meta.total). Needs traders.manage. */
export async function countTraders(token: string, status: "pending" | "approved"): Promise<number> {
  const response = await apiGet<ListResponse<unknown>>({
    path: "/admin/traders",
    locale: adminLocale,
    token,
    query: { status, page: 1, per_page: 1 },
  });
  return response.meta.total;
}

/** GET /admin/customers/{id}: details and addresses. An unknown id renders the not-found page. */
export async function getCustomer(token: string, id: number): Promise<AdminCustomerDetail> {
  const response = await apiGet<ItemResponse<AdminCustomerDetail>>({ path: `/admin/customers/${id}`, locale: adminLocale, token });
  return response.data;
}

/** GET /admin/orders?user_id=: the customer's orders, newest first (the contract's way, SRS §6.7). */
export function listCustomerOrders(token: string, userId: number, page: number): Promise<ListResponse<AdminOrderListItem>> {
  return apiGet<ListResponse<AdminOrderListItem>>({
    path: "/admin/orders",
    locale: adminLocale,
    token,
    query: { user_id: userId, page, per_page: CUSTOMERS_PER_PAGE },
  });
}

/**
 * GET /admin/governorates, for the shop address when converting to a trader. It needs
 * locations.manage; without it the list is empty and the convert form says so.
 */
export async function listGovernorates(token: string): Promise<AdminGovernorate[]> {
  try {
    const response = await apiGet<{ data: AdminGovernorate[] }>({ path: "/admin/governorates", locale: adminLocale, token });
    return response.data;
  } catch (error) {
    if (isApiError(error) && error.status === 403) return [];
    throw error;
  }
}
