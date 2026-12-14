import { MapPin } from "lucide-react";
import { BackLink } from "@/components/admin/BackLink";
import { Badge } from "@/components/admin/Badge";
import { SectionHeader } from "@/components/admin/SectionHeader";
import { adminT } from "@/features/admin/i18n";
import { CustomDistricts, type CustomDistrictRow } from "../components/CustomDistricts";
import { DistrictsManager } from "../components/DistrictsManager";
import { governorateId, locationsToken } from "../load";
import { closestDistrict } from "../match";
import { getGovernorate, listCustomDistricts, listDistricts } from "../services";

/**
 * /admin/locations/{id} (SRS §6.10): one governorate's districts (add, edit, hide, order), and the
 * districts its customers typed, to add with one tap.
 */
export async function GovernorateScreen({ params }: { params: Promise<{ id: string }> }) {
  const t = adminT("Locations");
  const token = await locationsToken();
  const id = await governorateId(params);
  const [governorate, districts, custom] = await Promise.all([
    getGovernorate(token, id),
    listDistricts(token, id),
    listCustomDistricts(token, id),
  ]);

  const rows: CustomDistrictRow[] = custom.map((item) => ({ ...item, same: closestDistrict(item.text, districts)?.name_ar }));

  return (
    <div data-page="themed" className="animate-page-in space-y-5">
      <SectionHeader
        icon={MapPin}
        title={governorate.name_ar}
        back={<BackLink list="/admin/locations" label={t("back")} />}
        meta={
          <Badge tone={governorate.delivery_enabled ? "success" : "neutral"}>
            {t("governorates.delivery")}: {governorate.delivery_enabled ? t("governorates.on") : t("governorates.off")}
          </Badge>
        }
      />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start">
        <DistrictsManager governorate={governorate} districts={districts} />
        <CustomDistricts items={rows} showGovernorate={false} />
      </div>
    </div>
  );
}
