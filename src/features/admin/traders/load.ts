import "server-only";
import { notFound } from "next/navigation";
import { getAdminToken, requireAbility } from "@/features/admin/auth/session";

/**
 * Every trader screen is the owner's (SRS §6.8, ability traders.manage), checked on the server
 * before anything loads. Returns the token, and whether the admin can open customers and orders.
 */
export async function tradersAccess() {
  const user = await requireAbility("traders.manage");
  const token = await getAdminToken();
  if (!token) notFound(); // requireAbility already redirected to login; this keeps the type narrow.
  return {
    token,
    canCustomers: user.abilities.includes("customers.view"),
    canOrders: user.abilities.includes("orders.manage"),
  };
}

/** A trader id (the user's id) from the URL: positive integers only, anything else is a 404. */
export async function traderId(params: Promise<{ id: string }>): Promise<number> {
  const { id } = await params;
  if (!/^[1-9]\d{0,9}$/.test(id)) notFound();
  return Number(id);
}
