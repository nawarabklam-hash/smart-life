import { z } from "zod";
import type { ListResponse } from "@/lib/api/types";

/** TEMPORARY: BACKEND_REQUESTS.md, item 5, until openapi.yaml has them (then the generated types). */
export const requestStatuses = ["new", "available", "declined"] as const;
export type RequestStatus = (typeof requestStatuses)[number];
export type AdminProductRequest = {
  id: number;
  created_at: string;
  description: string | null;
  /** A signed link that lives 5 minutes (the picture is private), or null without a picture. */
  image_url: string | null;
  customer: { id: number; name: string; phone: string | null };
  status: RequestStatus;
};
export type ProductRequestsPage = ListResponse<AdminProductRequest> & { meta: { status_counts: Record<RequestStatus, number> } };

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
