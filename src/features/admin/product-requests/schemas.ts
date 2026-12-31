import { z } from "zod";
import type { components, paths } from "@/lib/api/schema";

export type RequestStatus = components["schemas"]["ProductRequestStatus"];
/** The tabs, in this order. */
export const requestStatuses = ["new", "available", "declined"] as const satisfies RequestStatus[];
/** `image_url` is a signed link that lives 5 minutes (the picture is private), or null without a picture. */
export type AdminProductRequest = components["schemas"]["AdminProductRequest"];
/** GET /admin/product-requests: one page and, in meta, the number of each status. */
export type ProductRequestsPage = paths["/admin/product-requests"]["get"]["responses"][200]["content"]["application/json"];

export const REQUESTS_PER_PAGE = 20;

/** One status tab ("new" first: it waits for the team), a search and the page. */
export type RequestsQuery = { status: RequestStatus; q?: string; page: number };

export function parseRequestsQuery(searchParams: Record<string, string | string[] | undefined>): RequestsQuery {
  const first = (key: string) => {
    const value = searchParams[key];
    return Array.isArray(value) ? value[0] : value;
  };
  return {
    status: z.enum(requestStatuses).catch("new").parse(first("status")),
    q: z.string().trim().min(1).max(100).optional().catch(undefined).parse(first("q")),
    page: z.coerce.number().int().min(1).catch(1).parse(first("page") ?? 1),
  };
}

/** The list URL; the first tab and page 1 are left out. */
export function requestsHref(query: Partial<RequestsQuery>): string {
  const params = new URLSearchParams();
  if (query.status && query.status !== "new") params.set("status", query.status);
  if (query.q) params.set("q", query.q);
  if (query.page && query.page > 1) params.set("page", String(query.page));
  const search = params.toString();
  return search ? `/admin/product-requests?${search}` : "/admin/product-requests";
}
