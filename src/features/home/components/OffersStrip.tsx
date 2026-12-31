import { ArrowLeft, Gift, Tag } from "lucide-react";
import { useTranslations } from "next-intl";
import { buttonStyles } from "@/components/ui/button-styles";
import { Link } from "@/i18n/navigation";
import { links } from "@/lib/links";

/** The offers on the home page (owner, 2026-12-31): a light blue strip that opens all of them. Shown while there are any. */
export function OffersStrip() {
  const t = useTranslations("Home");
  return (
    <div className="relative flex items-center gap-2.5 overflow-hidden rounded-gallery border border-field-border bg-linear-to-l from-brand-soft to-surface px-3 py-4 shadow-card lg:gap-6 lg:rounded-banner lg:px-8 lg:py-6 ltr:bg-linear-to-r dark:to-surface-card dark:shadow-none">
      <Tag className="size-8 shrink-0 fill-brand/15 text-primary-on-soft lg:size-14" strokeWidth={1.5} aria-hidden />
      <h2 className="min-w-0 flex-1 text-sm/6 font-bold sm:text-base/6 lg:text-2xl/8">
        {t("offersTitle")}
        <span className="block">{t("offersLine")}</span>
      </h2>
      <Gift className="size-16 shrink-0 text-brand/35 max-lg:hidden" strokeWidth={1.25} aria-hidden />
      <Link href={links.offers()} className={buttonStyles({ className: "shrink-0 gap-1.5 px-3.5 text-[13px] lg:px-7 lg:text-sm" })}>
        {t("discoverOffers")}
        <ArrowLeft className="size-4 ltr:rotate-180" aria-hidden />
      </Link>
    </div>
  );
}
