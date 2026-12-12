import type { Metadata } from "next";
import { adminT } from "@/features/admin/i18n";
import { NewBannerScreen } from "@/features/admin/banners/screens/NewBannerScreen";

export const metadata: Metadata = { title: adminT("Banners")("new") };

/** /admin/content/banners/new: a new home banner (SRS §6.11). */
export default function AdminNewBannerPage() {
  return <NewBannerScreen />;
}
