import Link from "next/link";
import { Images, Plus } from "lucide-react";
import { buttonVariants } from "@/components/admin/ui/button";
import { adminT } from "@/features/admin/i18n";
import { cn } from "@/lib/utils";
import { BannersList, type BannerRow } from "../components/BannersList";
import { bannerToken } from "../load";
import { bannersHref, type AdminBanner } from "../schemas";
import { listBanners, listLinkRefs, targetNames } from "../services";

/** /admin/content/banners (SRS §6.11): the home banners in their order, on / off, sorted by dragging. */
export async function BannersScreen() {
  const t = adminT("Banners");
  const token = await bannerToken();
  const [banners, refs] = await Promise.all([listBanners(token), listLinkRefs(token)]);
  const names = await targetNames(token, banners, refs);

  // What each banner links to, in words. A target that no longer exists is flagged: the store then
  // shows the banner without a link (contract, x-implementation-notes).
  const rows: BannerRow[] = banners.map((banner: AdminBanner) => {
    const name = names.get(banner.id);
    const linkMissing = names.has(banner.id) && name === null;
    const type = banner.link_type ?? "none";
    const linkText =
      type === "none"
        ? t("link.none")
        : type === "url"
          ? (banner.link_target ?? "")
          : linkMissing
            ? t("link.missing")
            : t(`link.${type}`, { name: name ?? "" });
    return { ...banner, name_ar: t("name", { id: banner.id }), linkText, linkMissing };
  });

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <header className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-baseline gap-3">
            <h1 className="text-2xl/8 font-semibold">{t("title")}</h1>
            <p className="text-sm text-soft-foreground">{t("count", { count: banners.length })}</p>
          </div>
          <Link href={`${bannersHref}/new`} className={cn(buttonVariants(), "h-10 gap-1.5 rounded-lg px-4")}>
            <Plus className="size-4.5" aria-hidden />
            {t("new")}
          </Link>
        </div>
        <p className="text-sm text-soft-foreground">{banners.length > 1 ? t("sortHint") : t("intro")}</p>
      </header>

      {banners.length === 0 ? (
        <div className="flex flex-col items-center rounded-xl bg-muted/60 px-4 py-12 text-center">
          <Images className="size-8 text-muted-foreground" aria-hidden />
          <p className="mt-3 text-soft-foreground">{t("empty")}</p>
        </div>
      ) : (
        <BannersList banners={rows} />
      )}
    </div>
  );
}
