import type { Metadata } from "next";
import { adminT } from "@/features/admin/i18n";
import { CategoryScreen } from "@/features/admin/categories/screens/CategoryScreen";

export const metadata: Metadata = { title: adminT("Categories")("title") };

/** /admin/categories/{id}: edit one category (SRS §6.6). */
export default function AdminCategoryPage({ params }: PageProps<"/admin/categories/[id]">) {
  return <CategoryScreen params={params} />;
}
