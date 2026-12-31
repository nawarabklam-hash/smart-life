import { useTranslations } from "next-intl";
import { ApiImage } from "@/components/ui/ApiImage";
import { Link } from "@/i18n/navigation";
import type { Testimonial } from "@/lib/api/types";
import { links } from "@/lib/links";
import { cn } from "@/lib/utils";

/**
 * The product a review is about (owner, 2026-12-31): its picture and name, a link to its page. The server
 * sends none while the product is hidden. No price: the home page is cached with retail prices only.
 */
export function ReviewedProduct({
  product,
  onFollow,
  className,
}: {
  product: NonNullable<Testimonial["product"]>;
  /** Closes the reviews: the home page keeps its state, so Back would find them still open over it. */
  onFollow: () => void;
  className?: string;
}) {
  const t = useTranslations("Home");
  return (
    <Link
      href={links.product(product.slug)}
      onClick={onFollow}
      className={cn(
        "flex min-h-14 items-center gap-3 rounded-thumb bg-brand-soft p-2 transition-colors hover:bg-brand-soft-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
        className,
      )}
    >
      {product.image ? <ApiImage image={product.image} alt="" sizes="40px" className="size-10 shrink-0 rounded-lg bg-surface object-contain" /> : null}
      <span className="min-w-0">
        <span className="block text-xs text-fg-muted">{t("reviewedProduct")}</span>
        <bdi className="block truncate text-sm font-semibold text-primary-on-soft">{product.name}</bdi>
      </span>
    </Link>
  );
}
