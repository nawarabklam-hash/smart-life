import { PhonePage } from "@/components/layout/PhonePage";
import { getTranslations } from "next-intl/server";
import { pageBlock } from "@/components/ui/card-styles";

const block = `${pageBlock} rounded-card`;

/**
 * The product page while it loads: grey blocks in its shape (pictures, name, price, options).
 * `data-page="product"` already hides the shell's phone header and bottom bar, so nothing jumps;
 * a full screen high, so the footer never shows first and then drops.
 */
export default async function ProductLoading() {
  const t = await getTranslations("Errors");
  return (
    <PhonePage page="product" role="status" className="mx-auto min-h-dvh w-full max-w-7xl lg:px-6">
      <span className="sr-only">{t("loading")}</span>
      <div className="h-14 border-b border-border bg-surface lg:hidden" aria-hidden />
      <div className="px-4 py-3 lg:px-0 lg:py-4" aria-hidden>
        <div className={`${block} h-4 w-40`} />
      </div>
      <div className="lg:grid lg:grid-cols-[11fr_9fr] lg:gap-10" aria-hidden>
        <div className="px-4 lg:px-0">
          <div className={`${block} aspect-square w-full rounded-media`} />
        </div>
        <div className="mt-5 space-y-3 px-4 lg:mt-0 lg:px-0">
          <div className={`${block} h-3 w-20`} />
          <div className={`${block} h-6 w-3/4`} />
          <div className={`${block} h-8 w-32`} />
          <div className={`${block} h-4 w-24`} />
          <div className="flex gap-2.5 pt-4">
            {Array.from({ length: 4 }, (_, index) => (
              <div key={index} className={`${block} size-10 rounded-full`} />
            ))}
          </div>
          <div className={`${block} h-10.5 w-full rounded-full max-lg:hidden`} />
        </div>
      </div>
    </PhonePage>
  );
}
