import "server-only";
import { notFound } from "next/navigation";
import { getAdminToken, requireAbility } from "@/features/admin/auth/session";

/** Every locations screen needs locations.manage (owner and staff, SRS §6.1), checked on the server first. */
export async function locationsToken(): Promise<string> {
  await requireAbility("locations.manage");
  const token = await getAdminToken();
  if (!token) notFound(); // requireAbility already redirected to login; this keeps the type narrow.
  return token;
}

/** A governorate id from the URL: positive integers only, anything else is a 404 without asking the API. */
export async function governorateId(params: Promise<{ id: string }>): Promise<number> {
  const { id } = await params;
  if (!/^[1-9]\d{0,9}$/.test(id)) notFound();
  return Number(id);
}
