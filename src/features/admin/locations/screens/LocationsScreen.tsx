import { MapPin } from "lucide-react";
import { FreshOnVisit } from "@/components/admin/FreshOnVisit";
import { SectionHeader } from "@/components/admin/SectionHeader";
import { adminT } from "@/features/admin/i18n";
import { CustomDistricts, type CustomDistrictRow } from "../components/CustomDistricts";
import { GovernoratesList } from "../components/GovernoratesList";
import { loadForLocations } from "../load";
import { sameAs } from "../match";
import { listCustomDistricts, listDistricts, listGovernorates } from "../services";

/**
 * /admin/locations (SRS §6.10), owner's design: the governorates (enabled ones in their order,
 * disabled ones folded), and the districts customers typed, each with the official district it
 * probably means. Wide screens put the two side by side.
 */
export async function LocationsScreen() {
  const t = adminT("Locations");
  const { governorates, custom, ignored, districts } = await loadForLocations(async (token) => {
    const [governorates, custom, ignored] = await Promise.all([
      listGovernorates(token),
      listCustomDistricts(token),
      listCustomDistricts(token, undefined, true),
    ]);
    // The official districts of the governorates that have typed ones, to spot a copy.
    const ids = [...new Set(custom.map((item) => item.governorate_id))];
    const districts = new Map(await Promise.all(ids.map(async (id) => [id, await listDistricts(token, id)] as const)));
    return { governorates, custom, ignored, districts };
  });
  const rows: CustomDistrictRow[] = custom.map((item) => ({
    ...item,
    same: sameAs(item.text, districts.get(item.governorate_id) ?? []),
  }));
  const enabled = governorates.filter((item) => item.delivery_enabled).length;

  return (
    <div data-page="themed" className="animate-page-in space-y-5">
      <SectionHeader
        icon={MapPin}
        title={t("title")}
        count={t("count", { enabled, total: governorates.length })}
        description={t("intro")}
      />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start">
        <GovernoratesList governorates={governorates} />
        <FreshOnVisit>
          <CustomDistricts items={rows} ignored={ignored} showGovernorate />
        </FreshOnVisit>
      </div>
    </div>
  );
}
