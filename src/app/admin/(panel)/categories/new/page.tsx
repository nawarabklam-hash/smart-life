import type { Metadata } from "next";
import { adminT } from "@/features/admin/i18n";
import { NewCategoryScreen } from "@/features/admin/categories/screens/NewCategoryScreen";

export const metadata: Metadata = { title: adminT("Categories")("new") };

/** /admin/categories/new: a new category, top level or under `?parent=` (SRS §6.6). */
export default function AdminNewCategoryPage({ searchParams }: PageProps<"/admin/categories/new">) {
  return <NewCategoryScreen searchParams={searchParams} />;
}
