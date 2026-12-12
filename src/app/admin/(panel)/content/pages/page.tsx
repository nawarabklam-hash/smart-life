import type { Metadata } from "next";
import { adminT } from "@/features/admin/i18n";
import { PagesScreen } from "@/features/admin/pages/screens/PagesScreen";

export const metadata: Metadata = { title: adminT("Pages")("title") };

/** /admin/content/pages: the four static pages (SRS §6.11). */
export default function AdminPagesPage() {
  return <PagesScreen />;
}
