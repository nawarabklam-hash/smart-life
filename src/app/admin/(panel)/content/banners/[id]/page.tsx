import type { Metadata } from "next";
import { adminT } from "@/features/admin/i18n";
import { BannerScreen } from "@/features/admin/banners/screens/BannerScreen";

export const metadata: Metadata = { title: adminT("Banners")("title") };

/** /admin/content/banners/{id}: edit or delete a home banner (SRS §6.11). */
export default function AdminBannerPage({ params }: PageProps<"/admin/content/banners/[id]">) {
  return <BannerScreen params={params} />;
}
