import "server-only";
import { notFound } from "next/navigation";
import { getAdminToken, requireAbility } from "@/features/admin/auth/session";

/**
 * Every option type screen needs catalog.manage (SRS §6.6: owner and staff), checked on the server
 * before anything loads. Deleting a type or a value needs catalog.delete (the owner).
 */
export async function optionTypeAccess(): Promise<{ token: string; canDelete: boolean }> {
  const user = await requireAbility("catalog.manage");
  const token = await getAdminToken();
  if (!token) notFound(); // requireAbility already redirected to login; this keeps the type narrow.
  return { token, canDelete: user.abilities.includes("catalog.delete") };
}

/** An option type id from the URL: positive integers only, anything else is a 404 without asking the API. */
export async function optionTypeId(params: Promise<{ id: string }>): Promise<number> {
  const { id } = await params;
  if (!/^[1-9]\d{0,9}$/.test(id)) notFound();
  return Number(id);
}
