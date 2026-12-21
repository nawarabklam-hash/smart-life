import "server-only";
import { notFound } from "next/navigation";
import { apiGet } from "@/lib/api/server";
import type { ItemResponse, Locale, Order } from "@/lib/api/types";

/** The contract's order number shape (parameter OrderNumber): anything else is not an order. */
const ORDER_NUMBER = /^SL-\d+$/;

/**
 * GET /orders/{number}: one of the customer's own orders, with its timeline. Sends the customer's
 * token, so it is per request and never cached (CLAUDE.md). Someone else's order, or no such
 * order, is a 404 from the server: the not-found page.
 */
export async function getMyOrder(locale: Locale, token: string, number: string): Promise<Order> {
  if (!ORDER_NUMBER.test(number)) notFound();
  const response = await apiGet<ItemResponse<Order>>({ path: `/orders/${encodeURIComponent(number)}`, locale, token });
  return response.data;
}
