import "server-only";
import { notFound } from "next/navigation";
import { requireAbilityWith } from "@/features/admin/auth/session";

/**
 * Every category screen needs catalog.manage (owner and staff, SRS §6.1), checked on the server before anything shows;
 * `load` (the screen's data) starts together with the check. The flags
 * only decide what shows; the server refuses the rest anyway.
 */
export async function categoryAccess<T>(load: (token: string) => Promise<T>) {
  const { user, data } = await requireAbilityWith("catalog.manage", load);
  return {
    data: await data,
    /** Wholesale discount and minimum quantity (prices.manage, the owner). */
    canPrices: user.abilities.includes("prices.manage"),
    /** Delete an empty category (catalog.delete, the owner). */
    canDelete: user.abilities.includes("catalog.delete"),
  };
}

/** A category id from the URL: positive integers only, anything else is a 404 without asking the API. */
export async function categoryId(params: Promise<{ id: string }>): Promise<number> {
  const { id } = await params;
  if (!/^[1-9]\d{0,9}$/.test(id)) notFound();
  return Number(id);
}
