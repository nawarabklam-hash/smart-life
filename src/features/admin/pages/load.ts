import "server-only";
import { notFound } from "next/navigation";
import { getAdminToken, requireAbility } from "@/features/admin/auth/session";
import { isPageKey, type PageKey } from "./schemas";

/** Every page screen needs content.manage (SRS §6.1: owner and staff), checked on the server first. */
export async function pagesToken(): Promise<string> {
  return (await pagesAccess()).token;
}

/**
 * The token, and whether this admin may edit the contact information too: it lives in the store
 * settings, which are the owner's only (SRS §6.12, settings.manage). Staff do not see that card.
 */
export async function pagesAccess(): Promise<{ token: string; canContact: boolean }> {
  const user = await requireAbility("content.manage");
  const token = await getAdminToken();
  if (!token) notFound(); // requireAbility already redirected to login; this keeps the type narrow.
  return { token, canContact: user.abilities.includes("settings.manage") };
}

/** A page key from the URL: one of the four, anything else is a 404 without asking the API. */
export async function pageKey(params: Promise<{ key: string }>): Promise<PageKey> {
  const { key } = await params;
  if (!isPageKey(key)) notFound();
  return key;
}
