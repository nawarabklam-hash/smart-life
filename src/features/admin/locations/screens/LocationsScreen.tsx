import { MapPinned } from "lucide-react";
import { SectionHeader } from "@/components/admin/SectionHeader";
import { adminT } from "@/features/admin/i18n";
import { CustomDistricts } from "../components/CustomDistricts";
import { GovernoratesList } from "../components/GovernoratesList";
import { locationsToken } from "../load";
import { listCustomDistricts, listGovernorates } from "../services";

/**
 * /admin/locations (SRS §6.10): the governorates with their delivery switch and order, and the
 * districts customers typed, to add to the official lists. Wide screens put the two side by side.
 */
export async function LocationsScreen() {
  const t = adminT("Locations");
  const token = await locationsToken();
  const [governorates, custom] = await Promise.all([listGovernorates(token), listCustomDistricts(token)]);

  return (
    <div data-page="themed" className="animate-page-in space-y-5">
      <SectionHeader icon={MapPinned} title={t("title")} description={t("intro")} />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start">
        <GovernoratesList governorates={governorates} />
        <CustomDistricts items={custom} showGovernorate />
      </div>
    </div>
  );
}
