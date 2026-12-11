import "server-only";
import { notFound } from "next/navigation";
import { getAdminToken, requireAbility } from "@/features/admin/auth/session";

/** The settings are the owner's (SRS §6.12, ability settings.manage), checked on the server first. */
export async function settingsToken(): Promise<string> {
  await requireAbility("settings.manage");
  const token = await getAdminToken();
  if (!token) notFound(); // requireAbility already redirected to login; this keeps the type narrow.
  return token;
}
