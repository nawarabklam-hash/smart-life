import "server-only";
import { notFound } from "next/navigation";
import { getAdminToken, requireAbility } from "@/features/admin/auth/session";

/**
 * Every brand screen needs catalog.manage (SRS §6.6: owner and staff), checked on the server before
 * anything loads. Delete needs catalog.delete (the owner).
 */
export async function brandAccess(): Promise<{ token: string; canDelete: boolean }> {
  const user = await requireAbility("catalog.manage");
  const token = await getAdminToken();
  if (!token) notFound(); // requireAbility already redirected to login; this keeps the type narrow.
  return { token, canDelete: user.abilities.includes("catalog.delete") };
}

/** A brand id from the URL: positive integers only, anything else is a 404 without asking the API. */
export async function brandId(params: Promise<{ id: string }>): Promise<number> {
  const { id } = await params;
  if (!/^[1-9]\d{0,9}$/.test(id)) notFound();
  return Number(id);
}
