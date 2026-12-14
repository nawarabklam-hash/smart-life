import "server-only";
import { notFound } from "next/navigation";
import { getAdminToken, requireAbility, type AdminUser } from "@/features/admin/auth/session";

/**
 * Staff accounts are the owner's (SRS §4.5, §6.12, ability staff.manage), checked on the server first.
 * The signed-in admin comes back too: only the owner has staff.manage, so it is the owner's row.
 */
export async function staffAccess(): Promise<{ token: string; owner: AdminUser }> {
  const owner = await requireAbility("staff.manage");
  const token = await getAdminToken();
  if (!token) notFound(); // requireAbility already redirected to login; this keeps the type narrow.
  return { token, owner };
}
