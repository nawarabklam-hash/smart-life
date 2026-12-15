import { z } from "zod";
import type { components, paths } from "@/lib/api/schema";

type Schemas = components["schemas"];
export type AdminTraderListItem = Schemas["AdminTraderListItem"];
export type AdminTraderDetail = Schemas["AdminTraderDetail"];
export type TraderStatus = Schemas["TraderStatus"];
export type TraderSource = Schemas["TraderSource"];
export type TraderHistoryEntry = AdminTraderDetail["history"][number];

/** The contract's AdminPerPage maximum. */
export const TRADERS_PER_PAGE = 25;

/** The SRS §6.8 tabs, in its order. Pending comes first: it is what waits for the owner. */
export const traderStatuses = ["pending", "approved", "rejected", "suspended"] as const satisfies readonly TraderStatus[];

/**
 * The list: one status tab (required by the API), a search and the page. With no status in the URL
 * the screen opens "pending" when traders wait, else "approved" (owner's design).
 */
export type TradersQuery = { status: TraderStatus; q?: string; sort?: TraderSort; page: number };

/**
 * The list's sort (REQ11): orders count or confirmed wholesale purchases, "-" descending. None in the
 * URL: the API's own order (pending oldest first, the others latest decision first).
 */
export const traderSorts = ["orders", "-orders", "total", "-total"] as const satisfies readonly NonNullable<
  paths["/admin/traders"]["get"]["parameters"]["query"]
>["sort"][];
export type TraderSort = (typeof traderSorts)[number];

/** Traders in each tab for the same search (meta.status_counts, REQ11). */
export type TraderStatusCounts = Record<TraderStatus, number>;
export type TradersUrlQuery = Omit<TradersQuery, "status"> & { status?: TraderStatus };

export function parseTradersQuery(searchParams: Record<string, string | string[] | undefined>): TradersUrlQuery {
  const first = (key: string) => {
    const value = searchParams[key];
    return Array.isArray(value) ? value[0] : value;
  };
  return {
    status: z.enum(traderStatuses).optional().catch(undefined).parse(first("status")),
    q: z.string().trim().min(1).max(100).optional().catch(undefined).parse(first("q")),
    sort: z.enum(traderSorts).optional().catch(undefined).parse(first("sort")),
    page: z.coerce.number().int().min(1).catch(1).parse(first("page") ?? 1),
  };
}

/** The list URL, with its tab (the default tab depends on the counts, so it is always written); page 1 is left out. */
export function tradersHref(query: Partial<TradersQuery>): string {
  const params = new URLSearchParams();
  if (query.status) params.set("status", query.status);
  if (query.q) params.set("q", query.q);
  if (query.sort) params.set("sort", query.sort);
  if (query.page && query.page > 1) params.set("page", String(query.page));
  const search = params.toString();
  return search ? `/admin/traders?${search}` : "/admin/traders";
}

/** The trader's orders are paged in the trader page's own URL. `id` is the user's id. */
export function traderHref(id: number, page = 1): string {
  return page > 1 ? `/admin/traders/${id}?page=${page}` : `/admin/traders/${id}`;
}

/** The transitions of SRS §4.3 the owner makes, and which status each one starts from. */
export type TraderAction = "approve" | "reject" | "suspend" | "reactivate";

export const actionsFor: Record<TraderStatus, TraderAction[]> = {
  pending: ["approve", "reject"],
  approved: ["suspend"],
  rejected: [],
  suspended: ["reactivate"],
};

/** Reject and suspend need a reason the trader sees (SRS §4.3). */
export const needsReason = (action: TraderAction): action is "reject" | "suspend" => action === "reject" || action === "suspend";
