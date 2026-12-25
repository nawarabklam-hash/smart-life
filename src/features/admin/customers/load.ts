import "server-only";
import { notFound } from "next/navigation";
import { requireAbilityWith } from "@/features/admin/auth/session";

/**
 * Every customer screen needs customers.view (owner and staff, SRS §6.1), checked on the server
 * before anything shows; `load` (the screen's data) starts together with the check. Blocking, fixing the email and converting are the owner's: the flags only
 * decide which buttons show, and the server refuses the request anyway.
 */
export async function customersAccess<T>(load: (token: string) => Promise<T>) {
  const { user, token, data } = await requireAbilityWith("customers.view", load);
  return {
    token,
    data,
    canBlock: user.abilities.includes("customers.block"),
    canConvert: user.abilities.includes("traders.manage"),
    /** Trader counts, the pending bar and approve / reject in the list (SRS §4.3). */
    canTraders: user.abilities.includes("traders.manage"),
    canOrders: user.abilities.includes("orders.manage"),
  };
}

/** A customer id from the URL: positive integers only, anything else is a 404 without asking the API. */
export async function customerId(params: Promise<{ id: string }>): Promise<number> {
  const { id } = await params;
  if (!/^[1-9]\d{0,9}$/.test(id)) notFound();
  return Number(id);
}
