import type { OrderStatus } from "@/lib/api/types";

/**
 * Badge colours per status (owner's orders spec, 2026-12-21). Red only where the customer has
 * something to do (a rejected receipt); a cancelled order is over, so grey.
 */
export const STATUS_TONE: Record<OrderStatus, "info" | "success" | "danger" | "neutral"> = {
  PENDING_RECEIPT_REVIEW: "info",
  RECEIPT_REJECTED: "danger",
  PENDING_CONFIRMATION: "info",
  CONFIRMED: "info",
  PREPARING: "info",
  OUT_FOR_DELIVERY: "info",
  DELIVERED: "success",
  CANCELLED: "neutral",
};

/**
 * The steps every order goes through once its payment is settled (SRS §5.5). The timeline draws
 * the ones still ahead as empty circles; the contract's `timeline` only has the steps that happened.
 */
export const FLOW: OrderStatus[] = ["PENDING_CONFIRMATION", "CONFIRMED", "PREPARING", "OUT_FOR_DELIVERY", "DELIVERED"];

/** The steps still ahead of `status`: none once the order is delivered or cancelled. */
export function stepsAhead(status: OrderStatus): OrderStatus[] {
  if (status === "DELIVERED" || status === "CANCELLED") return [];
  const index = FLOW.indexOf(status);
  // Before the flow starts (a receipt under review or rejected): the whole flow is still ahead.
  return index === -1 ? FLOW : FLOW.slice(index + 1);
}

/** Orders per page in "My orders" (owner, 2026-12-21). */
export const ORDERS_PER_PAGE = 12;
