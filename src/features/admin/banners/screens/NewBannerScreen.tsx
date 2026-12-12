import { BackLink } from "@/components/admin/BackLink";
import { adminT } from "@/features/admin/i18n";
import { BannerForm } from "../components/BannerForm";
import { bannerToken } from "../load";
import { bannersHref } from "../schemas";
import { listLinkRefs } from "../services";

/** /admin/content/banners/new (SRS §6.11): a new home banner. */
export async function NewBannerScreen() {
  const t = adminT("Banners");
  const token = await bannerToken();
  const refs = await listLinkRefs(token);

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <header className="space-y-3">
        <BackLink list={bannersHref} label={t("back")} />
        <h1 className="text-2xl/8 font-semibold">{t("new")}</h1>
      </header>
      <BannerForm refs={refs} />
    </div>
  );
}
