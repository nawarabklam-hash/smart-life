import "server-only";
import { notFound } from "next/navigation";
import { getAdminToken, requireAbility } from "@/features/admin/auth/session";

/** Staff accounts are the owner's (SRS §4.5, §6.12, ability staff.manage), checked on the server first. */
export async function staffToken(): Promise<string> {
  await requireAbility("staff.manage");
  const token = await getAdminToken();
  if (!token) notFound(); // requireAbility already redirected to login; this keeps the type narrow.
  return token;
}
