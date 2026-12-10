import "server-only";
import { notFound } from "next/navigation";
import { getAdminToken, requireAbility } from "@/features/admin/auth/session";
import type { AdminOrderDetail } from "./schemas";
import { getOrder } from "./services";

/**
 * The order behind /admin/orders/{id} and its print page: checks the session and the
 * `orders.manage` ability on the server, then loads the order. Ids are positive integers:
 * anything else is not an order, so it is a 404 without asking the API.
 */
export async function loadOrder(params: Promise<{ id: string }>): Promise<AdminOrderDetail> {
  await requireAbility("orders.manage");
  const token = await getAdminToken();
  if (!token) notFound(); // requireAbility already redirected to login; this keeps the type narrow.

  const { id } = await params;
  if (!/^[1-9]\d{0,9}$/.test(id)) notFound();
  return getOrder(token, Number(id));
}
