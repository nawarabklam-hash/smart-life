import "server-only";
import { notFound } from "next/navigation";
import { requireAbilityWith } from "@/features/admin/auth/session";

/**
 * Every option type screen needs catalog.manage (SRS §6.6: owner and staff), checked on the server
 * before anything shows; `load` (the screen's data) starts together with the check. Deleting a type or a value needs catalog.delete (the owner).
 */
export async function optionTypeAccess<T>(load: (token: string) => Promise<T>): Promise<{ data: T; canDelete: boolean }> {
  const { user, data } = await requireAbilityWith("catalog.manage", load);
  return { data: await data, canDelete: user.abilities.includes("catalog.delete") };
}

/** An option type id from the URL: positive integers only, anything else is a 404 without asking the API. */
export async function optionTypeId(params: Promise<{ id: string }>): Promise<number> {
  const { id } = await params;
  if (!/^[1-9]\d{0,9}$/.test(id)) notFound();
  return Number(id);
}
