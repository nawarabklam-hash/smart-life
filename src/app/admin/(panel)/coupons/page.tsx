import type { Metadata } from "next";
import { adminT } from "@/features/admin/i18n";
import { CouponsScreen } from "@/features/admin/coupons/screens/CouponsScreen";

export const metadata: Metadata = { title: adminT("Coupons")("title") };

/** /admin/coupons: the coupons list (SRS §6.9). */
export default function AdminCouponsPage({ searchParams }: PageProps<"/admin/coupons">) {
  return <CouponsScreen searchParams={searchParams} />;
}
