import "server-only";
import { notFound } from "next/navigation";
import { getAdminToken, requireAbility } from "@/features/admin/auth/session";

/** Every banner screen needs content.manage (SRS §6.1: owner and staff), checked on the server first. */
export async function bannerToken(): Promise<string> {
  await requireAbility("content.manage");
  const token = await getAdminToken();
  if (!token) notFound(); // requireAbility already redirected to login; this keeps the type narrow.
  return token;
}

/** A banner id from the URL: positive integers only, anything else is a 404 without asking the API. */
export async function bannerId(params: Promise<{ id: string }>): Promise<number> {
  const { id } = await params;
  if (!/^[1-9]\d{0,9}$/.test(id)) notFound();
  return Number(id);
}
