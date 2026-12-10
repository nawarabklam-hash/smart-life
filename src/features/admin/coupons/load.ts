import "server-only";
import { notFound } from "next/navigation";
import { getAdminToken, requireAbility } from "@/features/admin/auth/session";

/**
 * Every coupon screen is the owner's (SRS §6.9, ability coupons.manage): checked on the server
 * before anything loads. Returns the admin token for the calls that follow.
 */
export async function couponsToken(): Promise<string> {
  await requireAbility("coupons.manage");
  const token = await getAdminToken();
  if (!token) notFound(); // requireAbility already redirected to login; this keeps the type narrow.
  return token;
}

/** A coupon id from the URL: positive integers only, anything else is a 404 without asking the API. */
export async function couponId(params: Promise<{ id: string }>): Promise<number> {
  const { id } = await params;
  if (!/^[1-9]\d{0,9}$/.test(id)) notFound();
  return Number(id);
}
