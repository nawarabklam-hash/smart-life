import { useTranslations } from "next-intl";
import { ApiImage } from "@/components/ui/ApiImage";
import { Logo } from "@/components/ui/Logo";
import { Link } from "@/i18n/navigation";
import type { ProductCard as Card } from "@/lib/api/types";
import { links } from "@/lib/links";
import { cn } from "@/lib/utils";
import { DiscountBadge, OldPrice, SypPrice } from "./Price";

/**
 * A product in a list (similar products now, categories and search later): square picture, the
 * name on two lines at most, the price of its first variant (SRS §2.5), the discount for retail only
 * (the server sends it only then), and "out of stock" when nothing is left.
 * `withPrice={false}` (similar products, owner's decision): no price and no discount badge, so a
 * cached product page never shows another product's old price; the price is on that product's page.
 */
export function ProductCard({
  product,
  sizes,
  withPrice = true,
  className,
}: {
  product: Card;
  sizes: string;
  withPrice?: boolean;
  className?: string;
}) {
  const t = useTranslations("Product");
  return (
    <Link
      href={links.product(product.slug)}
      className={cn(
        "group flex flex-col gap-2 rounded-media focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
        className,
      )}
    >
      <div className="relative aspect-square overflow-hidden rounded-media bg-surface-muted">
        {product.image ? (
          <ApiImage
            image={product.image}
            alt={product.name}
            sizes={sizes}
            className="size-full object-contain transition-transform duration-300 group-hover:scale-103 motion-reduce:transition-none"
          />
        ) : (
          <div className="grid size-full place-items-center">
            <Logo withText={false} title="" className="h-1/3 opacity-15" />
          </div>
        )}
        {withPrice && product.discount_pct ? <DiscountBadge pct={product.discount_pct} className="absolute start-2 top-2" /> : null}
      </div>
      <h3 className="line-clamp-2 text-sm/5 font-medium">{product.name}</h3>
      {withPrice ? (
        <div className="mt-auto flex flex-wrap items-baseline gap-x-2">
          <SypPrice value={product.price_syp} className="font-bold" />
          {product.compare_at_price ? <OldPrice value={product.compare_at_price_syp} className="text-xs" /> : null}
        </div>
      ) : null}
      {product.is_available ? null : <p className="text-xs font-semibold text-danger">{t("unavailable")}</p>}
    </Link>
  );
}
