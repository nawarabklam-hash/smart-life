import "server-only";
import { notFound } from "next/navigation";
import { requireAbilityWith } from "@/features/admin/auth/session";

/**
 * Every trader screen is the owner's (SRS §6.8, ability traders.manage), checked on the server
 * before anything shows; `load` (the screen's data) starts together with the check. Returns the token, and whether the admin can open customers and orders.
 */
export async function tradersAccess<T>(load: (token: string) => Promise<T>) {
  const { user, token, data } = await requireAbilityWith("traders.manage", load);
  return {
    token,
    data,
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
