import "server-only";
import { notFound } from "next/navigation";
import { requireAbilityWith } from "@/features/admin/auth/session";

/**
 * Every product screen needs products.manage (SRS §6.5: owner and staff), checked on the server
 * before anything shows; `load` (the screen's data) starts together with the check. Wholesale fields need prices.manage, delete needs catalog.delete (the owner).
 */
export async function productAccess<T>(load: (token: string) => Promise<T>): Promise<{ data: T; canPrices: boolean; canDelete: boolean }> {
  const { user, data } = await requireAbilityWith("products.manage", load);
  return {
    data: await data,
    canPrices: user.abilities.includes("prices.manage"),
    canDelete: user.abilities.includes("catalog.delete"),
  };
}

/** A product id from the URL: positive integers only, anything else is a 404 without asking the API. */
export async function productId(params: Promise<{ id: string }>): Promise<number> {
  const { id } = await params;
  if (!/^[1-9]\d{0,9}$/.test(id)) notFound();
  return Number(id);
}
