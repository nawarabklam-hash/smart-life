import { Images } from "lucide-react";
import { BackLink } from "@/components/admin/BackLink";
import { Badge } from "@/components/admin/Badge";
import { FreshOnVisit } from "@/components/admin/FreshOnVisit";
import { SectionHeader } from "@/components/admin/SectionHeader";
import { adminT } from "@/features/admin/i18n";
import { BannerForm } from "../components/BannerForm";
import { DeleteBanner } from "../components/DeleteBanner";
import { bannerId, loadForBanners } from "../load";
import { bannerTiming, bannersHref } from "../schemas";
import { getBanner, listLinkRefs, productName } from "../services";

/** /admin/content/banners/{id} (SRS §6.11): edit one banner, or delete it. */
export async function BannerScreen({ params }: { params: Promise<{ id: string }> }) {
  const t = adminT("Banners");
  const id = await bannerId(params);
  const { banner, refs, name } = await loadForBanners(async (token) => {
    const [banner, refs] = await Promise.all([getBanner(token, id), listLinkRefs(token)]);
    const target = banner.link_type === "product" ? Number(banner.link_target) : NaN;
    return { banner, refs, name: Number.isInteger(target) ? await productName(token, target) : undefined };
  });
  const timing = bannerTiming(banner, new Date());

  return (
    <div data-page="themed" className="animate-page-in mx-auto max-w-3xl space-y-5">
      <SectionHeader
        icon={Images}
        title={t("name", { id: banner.id })}
        back={<BackLink list={bannersHref} label={t("back")} />}
        meta={
          banner.is_active === false ? (
            <Badge tone="neutral">{t("inactive")}</Badge>
          ) : timing ? (
            <Badge tone={timing === "scheduled" ? "info" : "neutral"}>{t(timing)}</Badge>
          ) : null
        }
        actions={<DeleteBanner id={banner.id} />}
      />
      <FreshOnVisit>
        <BannerForm banner={banner} refs={refs} productName={name} />
      </FreshOnVisit>
    </div>
  );
}
