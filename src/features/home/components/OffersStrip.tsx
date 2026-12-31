import { ArrowLeft, ShoppingCart } from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { buttonStyles } from "@/components/ui/button-styles";
import { Link } from "@/i18n/navigation";
import { links } from "@/lib/links";

/**
 * The title of the offers' section (owner, 2026-12-31): a light blue strip that opens all the offers, with
 * a discount tag and a tilted gift box full of electronics (our own 3D pictures, `public/offers`). The gift
 * stands taller than the strip, over bars that lean like the logo. On phones the button goes under the
 * words and the tag is left out. A click anywhere opens it.
 */
export function OffersStrip() {
  const t = useTranslations("Home");
  return (
    <div className="relative mt-6 mb-3 flex items-center gap-2 rounded-gallery border border-field-border bg-linear-to-r from-brand-soft-hover via-surface to-brand-soft-hover py-5 ps-5 pe-1 shadow-card lg:mt-16 lg:mb-6 lg:h-44 lg:gap-8 lg:rounded-banner lg:py-0 lg:ps-10 lg:pe-8 dark:via-surface-card dark:shadow-none">
      <div className="absolute inset-0 overflow-hidden rounded-[inherit]" aria-hidden>
        <div className="absolute -inset-y-px -end-10 flex -skew-x-18 gap-3 lg:gap-5">
          <span className="w-3 bg-brand/10 lg:w-6" />
          <span className="w-6 bg-brand/15 lg:w-14" />
          <span className="w-40 bg-brand/20 lg:w-72" />
        </div>
      </div>
      <Image src="/offers/tag.webp" alt="" width={280} height={340} sizes="120px" className="relative h-34 w-auto shrink-0 max-lg:hidden" />
      {/* Not `relative`: the link's click area covers the whole strip. */}
      <div className="z-10 flex min-w-0 flex-1 flex-col items-start gap-3.5 lg:flex-row lg:items-center lg:justify-between lg:gap-8">
        <h2 className="text-xl/8 font-bold lg:text-[1.75rem]/11 xl:text-4xl/13">
          {t("offersTitle")}
          <span className="block">{t("offersLine")}</span>
        </h2>
        <Link href={links.offers()} className={buttonStyles({ className: "shrink-0 px-4 whitespace-nowrap after:absolute after:inset-0 lg:min-h-13 lg:px-7 lg:text-base" })}>
          <ShoppingCart className="size-5 max-lg:hidden" aria-hidden />
          {t("discoverOffers")}
          <ArrowLeft className="size-4 ltr:rotate-180" aria-hidden />
        </Link>
      </div>
      <Image src="/offers/gift.webp" alt="" width={760} height={748} sizes="(min-width: 1024px) 260px, 150px" className="relative -mt-9 -mb-3 h-37 w-auto shrink-0 lg:-mt-20 lg:-mb-4 lg:h-64" />
    </div>
  );
}
