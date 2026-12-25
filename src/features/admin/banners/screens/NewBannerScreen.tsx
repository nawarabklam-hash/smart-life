import { Images } from "lucide-react";
import { BackLink } from "@/components/admin/BackLink";
import { FreshOnVisit } from "@/components/admin/FreshOnVisit";
import { SectionHeader } from "@/components/admin/SectionHeader";
import { adminT } from "@/features/admin/i18n";
import { BannerForm } from "../components/BannerForm";
import { loadForBanners } from "../load";
import { bannersHref } from "../schemas";
import { listLinkRefs } from "../services";

/** /admin/content/banners/new (SRS §6.11): a new home banner. */
export async function NewBannerScreen() {
  const t = adminT("Banners");
  const refs = await loadForBanners(listLinkRefs);

  return (
    <div data-page="themed" className="animate-page-in mx-auto max-w-3xl space-y-5">
      <SectionHeader icon={Images} title={t("new")} back={<BackLink list={bannersHref} label={t("back")} />} />
      <FreshOnVisit>
        <BannerForm refs={refs} />
      </FreshOnVisit>
    </div>
  );
}
