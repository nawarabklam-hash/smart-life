import type { Metadata } from "next";
import { adminT } from "@/features/admin/i18n";
import { CouponScreen } from "@/features/admin/coupons/screens/CouponScreen";

export const metadata: Metadata = { title: adminT("Coupons")("title") };

/** /admin/coupons/{id}: one coupon and the orders that used it (SRS §6.9). */
export default function AdminCouponPage({ params, searchParams }: PageProps<"/admin/coupons/[id]">) {
  return <CouponScreen params={params} searchParams={searchParams} />;
}
