import type { Metadata } from "next";
import { adminT } from "@/features/admin/i18n";
import { NewProductScreen } from "@/features/admin/products/screens/NewProductScreen";

export const metadata: Metadata = { title: adminT("Products")("new") };

/** /admin/products/new: a new product (SRS §6.5). */
export default function AdminNewProductPage() {
  return <NewProductScreen />;
}
