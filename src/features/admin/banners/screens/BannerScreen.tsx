import { BackLink } from "@/components/admin/BackLink";
import { adminT } from "@/features/admin/i18n";
import { BannerForm } from "../components/BannerForm";
import { DeleteBanner } from "../components/DeleteBanner";
import { bannerId, bannerToken } from "../load";
import { bannersHref } from "../schemas";
import { getBanner, listLinkRefs, productName } from "../services";

/** /admin/content/banners/{id} (SRS §6.11): edit one banner, or delete it. */
export async function BannerScreen({ params }: { params: Promise<{ id: string }> }) {
  const t = adminT("Banners");
  const token = await bannerToken();
  const id = await bannerId(params);
  const [banner, refs] = await Promise.all([getBanner(token, id), listLinkRefs(token)]);
  const target = banner.link_type === "product" ? Number(banner.link_target) : NaN;
  const name = Number.isInteger(target) ? await productName(token, target) : undefined;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <header className="space-y-3">
        <BackLink list={bannersHref} label={t("back")} />
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <h1 className="text-2xl/8 font-semibold">{t("name", { id: banner.id })}</h1>
          {banner.is_active === false ? (
            <span className="inline-flex h-7 items-center rounded-full bg-muted px-3 text-sm/none font-semibold text-soft-foreground">
              {t("inactive")}
            </span>
          ) : null}
          <div className="flex w-full sm:ms-auto sm:w-auto">
            <DeleteBanner id={banner.id} />
          </div>
        </div>
      </header>
      <BannerForm banner={banner} refs={refs} productName={name} />
    </div>
  );
}
