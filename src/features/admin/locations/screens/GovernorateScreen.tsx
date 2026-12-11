import { BackLink } from "@/components/admin/BackLink";
import { adminT } from "@/features/admin/i18n";
import { cn } from "@/lib/utils";
import { CustomDistricts } from "../components/CustomDistricts";
import { DistrictsManager } from "../components/DistrictsManager";
import { governorateId, locationsToken } from "../load";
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

  return (
    <div className="space-y-5">
      <header className="space-y-3">
        <BackLink list="/admin/locations" label={t("back")} />
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <h1 className="text-2xl/8 font-semibold">{governorate.name_ar}</h1>
          <span
            className={cn(
              "inline-flex h-7 items-center rounded-full px-3 text-sm/none font-semibold",
              governorate.delivery_enabled ? "bg-success-soft text-success" : "bg-muted text-soft-foreground",
            )}
          >
            {t("governorates.delivery")}: {governorate.delivery_enabled ? t("governorates.on") : t("governorates.off")}
          </span>
        </div>
      </header>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start">
        <DistrictsManager governorate={governorate} districts={districts} />
        <CustomDistricts items={custom} showGovernorate={false} />
      </div>
    </div>
  );
}
