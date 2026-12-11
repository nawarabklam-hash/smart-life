import "server-only";
import { notFound } from "next/navigation";
import { getAdminToken, requireAbility } from "@/features/admin/auth/session";

/**
 * Every product screen needs products.manage (SRS §6.5: owner and staff), checked on the server
 * before anything loads. Wholesale fields need prices.manage, delete needs catalog.delete (the owner).
 */
export async function productAccess(): Promise<{ token: string; canPrices: boolean; canDelete: boolean }> {
  const user = await requireAbility("products.manage");
  const token = await getAdminToken();
  if (!token) notFound(); // requireAbility already redirected to login; this keeps the type narrow.
  return {
    token,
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
