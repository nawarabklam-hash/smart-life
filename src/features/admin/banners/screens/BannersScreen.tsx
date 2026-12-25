import Link from "next/link";
import { Images, Plus } from "lucide-react";
import { EmptyState } from "@/components/admin/EmptyState";
import { SectionHeader } from "@/components/admin/SectionHeader";
import { buttonVariants } from "@/components/admin/ui/button";
import { adminT } from "@/features/admin/i18n";
import { cn } from "@/lib/utils";
import { BannersList, type BannerRow } from "../components/BannersList";
import { loadForBanners } from "../load";
import { bannerTiming, bannersHref, type AdminBanner } from "../schemas";
import { listBanners, listLinkRefs, targetNames } from "../services";

/** /admin/content/banners (SRS §6.11): the home banners in their order, on / off, sorted by dragging. */
export async function BannersScreen() {
  const t = adminT("Banners");
  const { banners, names } = await loadForBanners(async (token) => {
    const [banners, refs] = await Promise.all([listBanners(token), listLinkRefs(token)]);
    return { banners, names: await targetNames(token, banners, refs) };
  });

  // What each banner links to, in words. A target that no longer exists is flagged: the store then
  // shows the banner without a link (contract, x-implementation-notes).
  const now = new Date();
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
    return { ...banner, name_ar: t("name", { id: banner.id }), linkText, linkMissing, timing: bannerTiming(banner, now) };
  });

  return (
    <div data-page="themed" className="animate-page-in mx-auto max-w-3xl space-y-5">
      <SectionHeader
        icon={Images}
        title={t("title")}
        count={t("count", { count: banners.length })}
        description={banners.length > 1 ? t("sortHint") : t("intro")}
        // An empty list says it in its own box, with the button there (one primary per page).
        actions={
          banners.length === 0 ? undefined : (
            <Link href={`${bannersHref}/new`} className={cn(buttonVariants(), "h-10 gap-1.5 rounded-lg px-4")}>
              <Plus className="size-4.5" aria-hidden />
              {t("new")}
            </Link>
          )
        }
      />

      {banners.length === 0 ? (
        <EmptyState
          icon={Images}
          title={t("emptyTitle")}
          text={t("empty")}
          action={
            <Link href={`${bannersHref}/new`} className={cn(buttonVariants(), "h-10 gap-1.5 rounded-lg px-4")}>
              <Plus className="size-4.5" aria-hidden />
              {t("emptyAction")}
            </Link>
          }
        />
      ) : (
        <BannersList banners={rows} />
      )}
    </div>
  );
}
