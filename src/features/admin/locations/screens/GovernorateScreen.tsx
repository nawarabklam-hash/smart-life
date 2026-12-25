import { MapPin } from "lucide-react";
import { BackLink } from "@/components/admin/BackLink";
import { Badge } from "@/components/admin/Badge";
import { FreshOnVisit } from "@/components/admin/FreshOnVisit";
import { SectionHeader } from "@/components/admin/SectionHeader";
import { adminT } from "@/features/admin/i18n";
import { CustomDistricts, type CustomDistrictRow } from "../components/CustomDistricts";
import { DeliveryFeeCard } from "../components/DeliveryFeeCard";
import { DistrictsManager } from "../components/DistrictsManager";
import { governorateId, loadForLocations } from "../load";
import { sameAs } from "../match";
import { getGovernorate, listCustomDistricts, listDistricts } from "../services";

/**
 * /admin/locations/{id} (SRS §6.10): the governorate's delivery fee and time (REQ13 16), its districts
 * (add, edit, hide, order), and the districts its customers typed.
 */
export async function GovernorateScreen({ params }: { params: Promise<{ id: string }> }) {
  const t = adminT("Locations");
  const id = await governorateId(params);
  const [governorate, districts, custom, ignored] = await loadForLocations((token) =>
    Promise.all([getGovernorate(token, id), listDistricts(token, id), listCustomDistricts(token, id), listCustomDistricts(token, id, true)]),
  );

  const rows: CustomDistrictRow[] = custom.map((item) => ({ ...item, same: sameAs(item.text, districts) }));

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
        <div className="grid gap-5">
          <FreshOnVisit>
            <DeliveryFeeCard governorate={governorate} />
          </FreshOnVisit>
          <DistrictsManager governorate={governorate} districts={districts} />
        </div>
        <FreshOnVisit>
          <CustomDistricts items={rows} ignored={ignored} showGovernorate={false} />
        </FreshOnVisit>
      </div>
    </div>
  );
}
