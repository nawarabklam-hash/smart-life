import { getTranslations } from "next-intl/server";
import { pageBlock } from "@/components/ui/card-styles";

const block = `${pageBlock} rounded-card`;

/**
 * Store loading state (owner's store-shell spec): grey blocks in the shape of content, pulsing
 * quietly (still for "reduce motion"). The header and bottom bar are already on screen.
 */
export default async function Loading() {
  const t = await getTranslations("Errors");
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 lg:px-6" role="status">
      <span className="sr-only">{t("loading")}</span>
      <div className={`${block} aspect-[2/1] w-full lg:aspect-[4/1]`} aria-hidden />
      <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4" aria-hidden>
        {Array.from({ length: 8 }, (_, index) => (
          <div key={index} className="space-y-2">
            <div className={`${block} aspect-square`} />
            <div className={`${block} h-4 w-3/4`} />
            <div className={`${block} h-4 w-1/3`} />
          </div>
        ))}
      </div>
    </div>
  );
}
