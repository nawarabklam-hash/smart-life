import type { Metadata } from "next";
import { adminT } from "@/features/admin/i18n";
import { NewBrandScreen } from "@/features/admin/brands/screens/NewBrandScreen";

export const metadata: Metadata = { title: adminT("Brands")("new") };

/** /admin/brands/new: a new brand (SRS §6.6). */
export default function AdminNewBrandPage() {
  return <NewBrandScreen />;
}
