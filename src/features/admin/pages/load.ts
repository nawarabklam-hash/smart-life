import "server-only";
import { notFound } from "next/navigation";
import { getAdminToken, requireAbility } from "@/features/admin/auth/session";
import { isPageKey, type PageKey } from "./schemas";

/** Every page screen needs content.manage (SRS §6.1: owner and staff), checked on the server first. */
export async function pagesToken(): Promise<string> {
  await requireAbility("content.manage");
  const token = await getAdminToken();
  if (!token) notFound(); // requireAbility already redirected to login; this keeps the type narrow.
  return token;
}

/** A page key from the URL: one of the four, anything else is a 404 without asking the API. */
export async function pageKey(params: Promise<{ key: string }>): Promise<PageKey> {
  const { key } = await params;
  if (!isPageKey(key)) notFound();
  return key;
}
