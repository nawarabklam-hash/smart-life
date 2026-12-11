import type { Metadata } from "next";
import { adminT } from "@/features/admin/i18n";
import { BrandsScreen } from "@/features/admin/brands/screens/BrandsScreen";

export const metadata: Metadata = { title: adminT("Brands")("title") };

/** /admin/brands: the brands list (SRS §6.6). */
export default function AdminBrandsPage() {
  return <BrandsScreen />;
}
