import { getTranslations } from "next-intl/server";
import { pageBlock } from "@/components/ui/card-styles";
import { ProductGridSkeleton } from "./ProductGridSkeleton";

const block = `${pageBlock} rounded-md`;

/**
 * A list page while it loads (category, search): the trail, the title, the phone toolbar, the
 * desktop filter pills, and six grey cards in the card's shape (owner's spec).
 */
export async function ListingLoading() {
  const t = await getTranslations("Errors");
  return (
    <div role="status" className="mx-auto w-full max-w-7xl px-4 pt-3 pb-10 lg:px-6 lg:pt-2">
      <span className="sr-only">{t("loading")}</span>
      <div aria-hidden>
        <div className={`${block} h-3.5 w-40`} />
        <div className={`${block} mt-4 h-6 w-48`} />
        <div className="mt-4 grid grid-cols-2 gap-2 lg:hidden">
          <div className={`${block} h-10 rounded-full`} />
          <div className={`${block} h-10 rounded-full`} />
        </div>
        <div className="mt-4 flex gap-2 max-lg:hidden">
          {Array.from({ length: 4 }, (_, index) => (
            <div key={index} className={`${block} h-10 w-28 rounded-full`} />
          ))}
        </div>
        <div className="mt-5 lg:mt-6">
          <ProductGridSkeleton />
        </div>
      </div>
    </div>
  );
}
