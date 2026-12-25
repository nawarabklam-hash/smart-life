import "server-only";
import { notFound } from "next/navigation";
import { requireAbilityWith } from "@/features/admin/auth/session";

/**
 * Every coupon screen is the owner's (SRS §6.9, ability coupons.manage): checked on the server
 * before anything shows; `load` (the screen's data) starts together with the check.
 */
export async function loadForCoupons<T>(load: (token: string) => Promise<T>): Promise<T> {
  const { data } = await requireAbilityWith("coupons.manage", load);
  return data;
}

/** A coupon id from the URL: positive integers only, anything else is a 404 without asking the API. */
export async function couponId(params: Promise<{ id: string }>): Promise<number> {
  const { id } = await params;
  if (!/^[1-9]\d{0,9}$/.test(id)) notFound();
  return Number(id);
}
