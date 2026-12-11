import type { Metadata } from "next";
import { adminT } from "@/features/admin/i18n";
import { GovernorateScreen } from "@/features/admin/locations/screens/GovernorateScreen";

export const metadata: Metadata = { title: adminT("Locations")("title") };

/** /admin/locations/{id}: one governorate's districts (SRS §6.10). */
export default function AdminGovernoratePage({ params }: PageProps<"/admin/locations/[id]">) {
  return <GovernorateScreen params={params} />;
}
