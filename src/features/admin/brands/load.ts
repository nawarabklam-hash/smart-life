import "server-only";
import { notFound } from "next/navigation";
import { requireAbilityWith } from "@/features/admin/auth/session";

/**
 * Every brand screen needs catalog.manage (owner and staff, SRS §6.1), checked on the server before anything shows;
 * `load` (the screen's data) starts together with the check.
 * Deleting a brand needs catalog.delete (the owner).
 */
export async function brandAccess<T>(load: (token: string) => Promise<T>) {
  const { user, data } = await requireAbilityWith("catalog.manage", load);
  return { data: await data, canDelete: user.abilities.includes("catalog.delete") };
}

/** A brand id from the URL: positive integers only, anything else is a 404 without asking the API. */
export async function brandId(params: Promise<{ id: string }>): Promise<number> {
  const { id } = await params;
  if (!/^[1-9]\d{0,9}$/.test(id)) notFound();
  return Number(id);
}
