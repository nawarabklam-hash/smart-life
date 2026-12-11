import type { Metadata } from "next";
import { adminT } from "@/features/admin/i18n";
import { CategoriesScreen } from "@/features/admin/categories/screens/CategoriesScreen";

export const metadata: Metadata = { title: adminT("Categories")("title") };

/** /admin/categories: the category tree (SRS §6.6). */
export default function AdminCategoriesPage() {
  return <CategoriesScreen />;
}
