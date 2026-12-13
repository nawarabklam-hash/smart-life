import { z } from "zod";
import type { components, paths } from "@/lib/api/schema";

type Schemas = components["schemas"];
export type OrderStatus = Schemas["OrderStatus"];
export type PriceType = Schemas["PriceType"];
export type PaymentMethod = Schemas["PaymentMethod"];
export type AdminOrderListItem = Schemas["AdminOrderListItem"];
export type AdminOrderDetail = Schemas["AdminOrderDetail"];
export type ReceiptView = Schemas["ReceiptView"];
export type OrderNote = Schemas["OrderNote"];
/** GET /admin/orders: the page and, in meta, how many orders each status holds (REQ8). */
export type OrdersList = paths["/admin/orders"]["get"]["responses"][200]["content"]["application/json"];
export type StatusCounts = OrdersList["meta"]["status_counts"];
export type OrderActionName = AdminOrderDetail["available_actions"][number];
/** The statuses POST /admin/orders/{id}/advance accepts. */
export type AdvanceTarget = paths["/admin/orders/{id}/advance"]["post"]["requestBody"]["content"]["application/json"]["to"];

/** Values in the contract's order, which is also the order of the lifecycle (SRS §5, §6.4). */
export const orderStatuses = [
  "PENDING_RECEIPT_REVIEW",
  "RECEIPT_REJECTED",
  "PENDING_CONFIRMATION",
  "CONFIRMED",
  "PREPARING",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "CANCELLED",
] as const satisfies readonly OrderStatus[];
export const priceTypes = ["retail", "wholesale"] as const satisfies readonly PriceType[];
export const paymentMethods = ["cod", "shamcash"] as const satisfies readonly PaymentMethod[];

/** The contract's AdminPerPage maximum: one page shows up to 25 orders. */
export const ORDERS_PER_PAGE = 25;

/**
 * Filters of the orders list (SRS §6.4), read from the URL with the API's own param names
 * (CLAUDE.md, lists). A value the contract does not allow is dropped, never sent.
 * Range rules (from <= to) are the server's: a bad range comes back as VALIDATION_FAILED.
 */
export type OrdersQuery = {
  q?: string;
  /** One status or more, joined with OR (REQ7): `status[]=CONFIRMED&status[]=PREPARING` in the URL and the API. */
  status?: OrderStatus[];
  type?: PriceType;
  payment_method?: PaymentMethod;
  governorate_id?: number;
  from?: string;
  to?: string;
  page: number;
};

/** Filter keys, without search and page: used to count the active filters. */
export const filterKeys = ["status", "type", "payment_method", "governorate_id", "from", "to"] as const;

export function parseOrdersQuery(searchParams: Record<string, string | string[] | undefined>): OrdersQuery {
  const first = (key: string) => {
    const value = searchParams[key];
    return Array.isArray(value) ? value[0] : value;
  };
  const optional = <T extends z.ZodType>(schema: T) => schema.optional().catch(undefined);

  return {
    q: optional(z.string().trim().min(1).max(100)).parse(first("q")),
    status: parseStatuses(searchParams["status[]"] ?? searchParams.status),
    type: optional(z.enum(priceTypes)).parse(first("type")),
    payment_method: optional(z.enum(paymentMethods)).parse(first("payment_method")),
    governorate_id: optional(z.coerce.number().int().positive()).parse(first("governorate_id")),
    from: optional(z.iso.date()).parse(first("from")),
    to: optional(z.iso.date()).parse(first("to")),
    page: z.coerce.number().int().min(1).catch(1).parse(first("page") ?? 1),
  };
}

/** Known statuses from `status[]` (or a single `status=`), each once, in the lifecycle order. */
function parseStatuses(value: string | string[] | undefined): OrderStatus[] | undefined {
  const given = (Array.isArray(value) ? value : value ? [value] : []).filter((item): item is OrderStatus =>
    (orderStatuses as readonly string[]).includes(item),
  );
  const list = orderStatuses.filter((status) => given.includes(status));
  return list.length ? list : undefined;
}

/** The list URL for a query: empty values are left out, page 1 is the default, statuses as `status[]`. */
export function ordersHref(query: Partial<OrdersQuery>): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === "" || (key === "page" && value === 1)) continue;
    if (key === "status" && Array.isArray(value)) {
      for (const status of value) params.append("status[]", status);
      continue;
    }
    params.set(key, String(value));
  }
  const search = params.toString();
  return search ? `/admin/orders?${search}` : "/admin/orders";
}

/*
 * Order actions and notes (SRS §5.5, §6.4). Limits are the contract's. Messages are keys under
 * Order.form in messages/admin/ar.json; the server checks everything again.
 */
const REASON_MAX = 1000;
const NOTE_MAX = 5000;

const reason = z.string().trim().min(1, "reasonRequired").max(REASON_MAX, "reasonTooLong");

export const reasonSchema = z.object({ reason });
export type ReasonInput = z.infer<typeof reasonSchema>;

export const cancelSchema = z.object({ reason, fraud: z.boolean(), block: z.boolean() });
export type CancelInput = z.infer<typeof cancelSchema>;

export const noteSchema = z.object({
  body: z.string().trim().min(1, "noteRequired").max(NOTE_MAX, "noteTooLong"),
});
export type NoteInput = z.infer<typeof noteSchema>;
