import type { Metadata } from "next";
import { adminT } from "@/features/admin/i18n";
import { LocationsScreen } from "@/features/admin/locations/screens/LocationsScreen";

export const metadata: Metadata = { title: adminT("Locations")("title") };

/** /admin/locations: governorates, delivery and the districts customers typed (SRS §6.10). */
export default function AdminLocationsPage() {
  return <LocationsScreen />;
}
