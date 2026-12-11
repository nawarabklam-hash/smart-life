import type { Metadata } from "next";
import { adminT } from "@/features/admin/i18n";
import { BrandScreen } from "@/features/admin/brands/screens/BrandScreen";

export const metadata: Metadata = { title: adminT("Brands")("title") };

/** /admin/brands/{id}: edit one brand (SRS §6.6). */
export default function AdminBrandPage({ params }: PageProps<"/admin/brands/[id]">) {
  return <BrandScreen params={params} />;
}
