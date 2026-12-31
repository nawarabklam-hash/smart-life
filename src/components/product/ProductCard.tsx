import { useTranslations } from "next-intl";
import { ApiImage } from "@/components/ui/ApiImage";
import { buttonStyles } from "@/components/ui/button-styles";
import { Logo } from "@/components/ui/Logo";
import { QuickAdd } from "@/features/cart/components/QuickAdd";
import { Link } from "@/i18n/navigation";
import type { ProductCard as Card } from "@/lib/api/types";
import { links } from "@/lib/links";
import { cn } from "@/lib/utils";
import { DiscountBadge, OldPrice, SypPrice } from "./Price";

const cardButton = "w-full gap-1.5 px-2 text-[13px]";

/**
 * A product in a list (owner's category spec; new look, 2026-12-31): the whole card links to the
 * product. One white card; inside it the square picture sits in its own soft grey frame, edge to edge. In light
 * mode the picture is multiplied onto the frame, so a photo's white background disappears into it. Under it the brand
 * (when the server sends one), the name on two lines at most, then the price of its first variant (SRS §2.5) in short
 * pounds ("183,580 ل.س").
 * - Retail: the struck old price and the "-X%" badge, only when the server sends them.
 * - Approved trader (`price_type` wholesale): a small "Wholesale" badge on the picture, never a discount.
 * - Out of stock: the card faded, a white "Out of stock" strip across the picture; under it "Back soon"
 *   when the owner marked the product as on its way (owner, 2026-12-31: never "soon" alone).
 * `withPrice={false}` (similar products, owner's decision): no price and no discount badge, so a
 * cached product page never shows another product's old price; the price is on that product's page.
 * "Add to cart" adds one piece when the product has a single combination (`quick_add_variant_id`). It
 * sits beside the link, not inside it (a button inside a link is invalid). Any other product shows a
 * button that is part of the link: its options are picked on its page.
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
    <div
      className={cn(
        "relative flex flex-col rounded-gallery border border-transparent bg-surface p-1.5 shadow-card lg:p-2 dark:border-border dark:bg-surface-card dark:shadow-none",
        className,
      )}
    >
      <Link
        href={links.product(product.slug)}
        className={cn(
          "group flex flex-1 flex-col rounded-thumb focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
          !product.is_available && "opacity-55",
        )}
      >
        <div className="relative isolate aspect-square overflow-hidden rounded-thumb bg-surface-muted dark:bg-surface">
          {product.image ? (
            <ApiImage
              image={product.image}
              alt={product.name}
              sizes={sizes}
              priority={priority}
              className="size-full object-contain mix-blend-multiply transition-transform duration-300 group-hover:scale-103 motion-reduce:transition-none dark:mix-blend-normal"
            />
          ) : (
            <div className="grid size-full place-items-center">
              <Logo withText={false} title="" className="h-auto w-[30%] opacity-25" />
            </div>
          )}
          {discount ? <DiscountBadge pct={discount} className="absolute start-2 top-2" /> : null}
          {withPrice && wholesale ? (
            <span className="absolute start-2 top-2 rounded-md bg-primary-on-soft px-1.5 py-0.5 text-[11px] font-bold text-on-primary">
              {t("wholesaleBadge")}
            </span>
          ) : null}
          {product.is_available ? null : (
            <p className="absolute inset-x-0 top-1/2 -translate-y-1/2 bg-surface py-1.5 text-center text-xs font-bold text-danger">
              {t("unavailable")}
              {product.coming_soon ? <span className="mt-1 block text-fg">{t("backSoon")}</span> : null}
            </p>
          )}
        </div>
        <div className="flex flex-1 flex-col px-1.5 pt-2.5 pb-1.5">
          {product.brand ? <p className="truncate text-[11px]/4 text-fg-muted">{product.brand.name}</p> : null}
          <h3 className="mt-0.5 line-clamp-2 text-[13px]/5 font-semibold lg:text-sm/5.5">{product.name}</h3>
          {withPrice ? (
            <div className="mt-auto flex flex-wrap items-baseline gap-x-2 pt-2.5">
              <SypPrice value={product.price_syp} short className="text-base/6 font-bold lg:text-lg/7" />
              {!wholesale && product.compare_at_price_syp ? <OldPrice value={product.compare_at_price_syp} short className="text-xs" /> : null}
            </div>
          ) : null}
          {!quickAdd ? (
            <span
              className={buttonStyles({
                variant: "secondary",
                className: cn(cardButton, withPrice ? "mt-2" : "mt-auto", "border-transparent bg-brand-soft text-primary-on-soft group-hover:bg-brand-soft-hover"),
              })}
            >
              {t(withPrice && product.is_available ? "viewOptions" : "viewProduct")}
            </span>
          ) : null}
        </div>
      </Link>
      {quickAdd ? (
        <div className="px-1.5 pt-0.5 pb-1.5">
          <QuickAdd variantId={quickAdd} productName={product.name} className={cardButton} />
        </div>
      ) : null}
    </div>
  );
}
