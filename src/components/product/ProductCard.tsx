import { useTranslations } from "next-intl";
import { ApiImage } from "@/components/ui/ApiImage";
import { Logo } from "@/components/ui/Logo";
import { QuickAdd } from "@/features/cart/components/QuickAdd";
import { Link } from "@/i18n/navigation";
import type { ProductCard as Card } from "@/lib/api/types";
import { links } from "@/lib/links";
import { cn } from "@/lib/utils";
import { DiscountBadge, OldPrice, SypPrice } from "./Price";

/**
 * A product in a list (owner's category spec): the whole card links to the product. Square
 * picture on a light background, the brand (when the server sends one), the name on two lines at
 * most, then the price of its first variant (SRS §2.5) in short pounds ("183,580 ل.س").
 * - Retail: the struck old price and the "-X%" badge, only when the server sends them.
 * - Approved trader (`price_type` wholesale): a small "Wholesale" badge, never a discount.
 * - Out of stock: the card faded, a white "Out of stock" strip across the picture.
 * `withPrice={false}` (similar products, owner's decision): no price and no discount badge, so a
 * cached product page never shows another product's old price; the price is on that product's page.
 * A "+" at the picture's bottom end adds one piece when the product has a single combination
 * (`quick_add_variant_id`). It sits beside the link, not inside it (a button inside a link is invalid).
 */
export function ProductCard({
  product,
  sizes,
  withPrice = true,
  priority = false,
  className,
}: {
  product: Card;
  sizes: string;
  withPrice?: boolean;
  /** The first cards of a list load at once (they are the page's largest paint). */
  priority?: boolean;
  className?: string;
}) {
  const t = useTranslations("Product");
  const wholesale = product.price_type === "wholesale";
  const discount = withPrice && !wholesale && product.discount_pct ? product.discount_pct : null;

  const quickAdd = withPrice && product.is_available ? product.quick_add_variant_id : null;

  return (
    <div className={cn("relative flex flex-col", className)}>
      <Link
        href={links.product(product.slug)}
        className={cn(
          "group flex flex-1 flex-col gap-1.5 rounded-media focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
          !product.is_available && "opacity-55",
        )}
      >
        <div className="relative mb-1 aspect-square overflow-hidden rounded-media bg-surface-muted">
          {product.image ? (
            <ApiImage
              image={product.image}
              alt={product.name}
              sizes={sizes}
              priority={priority}
              className="size-full object-contain transition-transform duration-300 group-hover:scale-103 motion-reduce:transition-none"
            />
          ) : (
            <div className="grid size-full place-items-center">
              <Logo withText={false} title="" className="h-auto w-[30%] opacity-25" />
            </div>
          )}
          {discount ? <DiscountBadge pct={discount} className="absolute start-2 top-2" /> : null}
          {product.is_available ? null : (
            <p className="absolute inset-x-0 top-1/2 -translate-y-1/2 bg-surface py-1.5 text-center text-xs font-bold text-danger">
              {t("unavailable")}
            </p>
          )}
        </div>
        {product.brand ? <p className="truncate text-[11px] text-fg-muted">{product.brand.name}</p> : null}
        <h3 className="line-clamp-2 text-[13px]/5 font-medium">{product.name}</h3>
        {withPrice ? (
          <div className="mt-auto flex flex-wrap items-center gap-x-2 gap-y-1 pt-0.5">
            <SypPrice value={product.price_syp} short className="text-[15px] font-bold" />
            {wholesale ? (
              <span className="rounded-md bg-brand-soft px-1.5 py-0.5 text-[11px] font-bold text-primary-on-soft">
                {t("wholesaleBadge")}
              </span>
            ) : product.compare_at_price_syp ? (
              <OldPrice value={product.compare_at_price_syp} short className="text-xs" />
            ) : null}
          </div>
        ) : null}
      </Link>
      {quickAdd ? (
        // The circle 8px from the picture's corner (phones: 6px + the 2px between the 44px area and the 40px circle).
        <div className="pointer-events-none absolute inset-x-0 top-0 flex aspect-square items-end justify-end p-1.5 lg:p-2">
          <QuickAdd variantId={quickAdd} productName={product.name} />
        </div>
      ) : null}
    </div>
  );
}
