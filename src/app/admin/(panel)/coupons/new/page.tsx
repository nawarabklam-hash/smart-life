import type { Metadata } from "next";
import { adminT } from "@/features/admin/i18n";
import { NewCouponScreen } from "@/features/admin/coupons/screens/NewCouponScreen";

export const metadata: Metadata = { title: adminT("Coupons")("new") };

/** /admin/coupons/new: create a coupon (SRS §5.3). */
export default function AdminNewCouponPage() {
  return <NewCouponScreen />;
}
