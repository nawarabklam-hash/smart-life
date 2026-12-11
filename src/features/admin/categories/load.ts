import "server-only";
import { notFound } from "next/navigation";
import { getAdminToken, requireAbility, type AdminUser } from "@/features/admin/auth/session";

/** What a category screen may show, from the signed-in admin's abilities (SRS §6.1). */
export type CategoryAccess = {
  token: string;
  /** Wholesale discount and minimum quantity (prices.manage, the owner). */
  canPrices: boolean;
  /** Delete an empty category (catalog.delete, the owner). */
  canDelete: boolean;
};

/**
 * Every category screen needs catalog.manage (SRS §6.6: owner and staff), checked on the server
 * before anything loads.
 */
export async function categoryAccess(): Promise<CategoryAccess> {
  const user: AdminUser = await requireAbility("catalog.manage");
  const token = await getAdminToken();
  if (!token) notFound(); // requireAbility already redirected to login; this keeps the type narrow.
  return {
    token,
    canPrices: user.abilities.includes("prices.manage"),
    canDelete: user.abilities.includes("catalog.delete"),
  };
}

/** A category id from the URL: positive integers only, anything else is a 404 without asking the API. */
export async function categoryId(params: Promise<{ id: string }>): Promise<number> {
  const { id } = await params;
  if (!/^[1-9]\d{0,9}$/.test(id)) notFound();
  return Number(id);
}
