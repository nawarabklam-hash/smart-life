import type { Metadata } from "next";
import { adminT } from "@/features/admin/i18n";
import { BannersScreen } from "@/features/admin/banners/screens/BannersScreen";

export const metadata: Metadata = { title: adminT("Banners")("title") };

/** /admin/content/banners: the home banners (SRS §6.11). */
export default function AdminBannersPage() {
  return <BannersScreen />;
}
