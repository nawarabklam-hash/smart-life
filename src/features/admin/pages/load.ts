import "server-only";
import { notFound } from "next/navigation";
import { requireAbilityWith } from "@/features/admin/auth/session";
import { isPageKey, type PageKey } from "./schemas";

/**
 * Every page screen needs content.manage (SRS §6.1: owner and staff), checked on the server before
 * anything shows; `load` (the screen's data) starts together with the check. `canContact`: this admin
 * may edit the contact information too. It lives in the store settings, which are the owner's only
 * (SRS §6.12, settings.manage), so it is asked for after the check, never for staff.
 */
export async function pagesAccess<T>(load: (token: string) => Promise<T>) {
  const { user, token, data } = await requireAbilityWith("content.manage", load);
  return { token, data, canContact: user.abilities.includes("settings.manage") };
}

/** A page key from the URL: one of the four, anything else is a 404 without asking the API. */
export async function pageKey(params: Promise<{ key: string }>): Promise<PageKey> {
  const { key } = await params;
  if (!isPageKey(key)) notFound();
  return key;
}
