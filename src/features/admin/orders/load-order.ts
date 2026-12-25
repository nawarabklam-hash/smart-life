import "server-only";
import { notFound } from "next/navigation";
import { requireAbilityWith, type AdminUser } from "@/features/admin/auth/session";
import type { AdminOrderDetail } from "./schemas";
import { getOrder } from "./services";

/**
 * The order behind /admin/orders/{id} and its print page: checks the session and the
 * `orders.manage` ability on the server while the order loads. Ids are positive integers:
 * anything else is not an order, so it is a 404 without asking the API.
 */
export async function loadOrder(params: Promise<{ id: string }>): Promise<{ order: AdminOrderDetail; user: AdminUser }> {
  const { user, data } = await requireAbilityWith("orders.manage", async (token) => {
    const { id } = await params;
    if (!/^[1-9]\d{0,9}$/.test(id)) notFound();
    return getOrder(token, Number(id));
  });
  return { order: await data, user };
}
