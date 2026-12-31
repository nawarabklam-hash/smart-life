import { useTranslations } from "next-intl";
import { BrandMark } from "@/components/product/BrandMark";
import { ScrollRow } from "@/components/ui/ScrollRow";
import { Link } from "@/i18n/navigation";
import type { BrandSummary } from "@/lib/api/types";
import { links } from "@/lib/links";

/**
 * "Shop by brand" (owner's home spec): a 72px circle per brand, opening the brand page: its logo with
 * the name under it, or without a logo the whole name inside the circle (and not again under it). Phones: a row swiped sideways. Desktop: 8 a row; with
 * more, the same row scrolls and two arrows move it a page (8 brands) at a time (ScrollRow).
 */
export function BrandRow({ brands }: { brands: BrandSummary[] }) {
  const t = useTranslations("Home");

  return (
    <ScrollRow previousLabel={t("previous")} nextLabel={t("next")} className="gap-4 lg:gap-0" arrowsClassName="top-9">
      {brands.map((brand) => (
        <li key={brand.id} className="shrink-0 snap-start lg:w-1/8">
          <Link
            href={links.brand(brand.slug)}
            className="group mx-auto flex w-20 flex-col items-center gap-2 rounded-card py-1 focus-visible:outline-2 focus-visible:outline-primary"
          >
            <BrandMark
              brand={brand}
              sizes="72px"
              className="size-18 transition-colors group-hover:border-primary"
              fallback="name"
            />
            {brand.logo ? (
              <span className="line-clamp-2 text-center text-[0.6875rem] leading-tight font-medium">{brand.name}</span>
            ) : null}
          </Link>
        </li>
      ))}
    </ScrollRow>
  );
}
