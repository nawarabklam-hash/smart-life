import { getTranslations } from "next-intl/server";
import { ProductCard } from "@/components/product/ProductCard";
import type { ProductCard as Card } from "@/lib/api/types";

/**
 * "Similar products" (SRS §2.7, up to 8 from the server). Phones: one row that scrolls sideways,
 * each card 42% wide. Desktop: four cards a row. Hidden when there are none.
 * Without prices (owner's decision, 2026-12-19): this page is cached under its own product's tag,
 * so another product's price here could stay old for up to 10 minutes after it changes.
 */
export async function SimilarProducts({ products }: { products: Card[] }) {
  if (products.length === 0) return null;
  const t = await getTranslations("Product");

  return (
    <section aria-labelledby="similar-title" className="mx-auto mt-8 w-full max-w-7xl lg:mt-12 lg:px-6">
      <h2 id="similar-title" className="px-4 text-lg font-bold lg:px-0 lg:text-2xl">
        {t("similar")}
      </h2>
      <ul className="mt-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto overscroll-x-contain px-4 pb-2 [scrollbar-width:none] lg:grid lg:snap-none lg:grid-cols-4 lg:gap-6 lg:overflow-visible lg:px-0 [&::-webkit-scrollbar]:hidden">
        {products.map((product) => (
          <li key={product.id} className="flex w-[42%] shrink-0 snap-start lg:w-auto">
            <ProductCard product={product} sizes="(min-width: 1024px) 300px, 42vw" withPrice={false} className="w-full" />
          </li>
        ))}
      </ul>
    </section>
  );
}
