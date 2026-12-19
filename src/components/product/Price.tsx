import { useTranslations } from "next-intl";
import type { Money, Syp } from "@/lib/api/types";
import { formatPrice, formatSyp } from "@/lib/format";
import { cn } from "@/lib/utils";

/*
 * Price pieces shared by the product page and the product cards. Amounts come ready from the
 * server: these only format them (CLAUDE.md, Store rules). Dollars first, then pounds.
 */

/** A dollar amount, left to right in both languages. */
export function Usd({ value, className }: { value: Money; className?: string }) {
  return (
    <span dir="ltr" className={className}>
      {formatPrice(value)}
    </span>
  );
}

/** The old price, struck through (retail only: the server sends it only then). */
export function OldPrice({ value, className }: { value: Money; className?: string }) {
  const t = useTranslations("Product");
  return (
    <del dir="ltr" className={cn("text-fg-muted", className)}>
      <span className="sr-only">{t("oldPrice")} </span>
      {formatPrice(value)}
    </del>
  );
}

/** "-10%": white on red in both modes (owner's product spec). */
export function DiscountBadge({ pct, className }: { pct: number; className?: string }) {
  const t = useTranslations("Product");
  return (
    <span className={cn("inline-flex items-center rounded-md bg-sale px-1.5 py-0.5 text-[11px] font-bold text-on-sale", className)}>
      <span aria-hidden dir="ltr">
        -{pct}%
      </span>
      <span className="sr-only">{t("discount", { pct })}</span>
    </span>
  );
}

/**
 * "15,600 ل.س", or with `long` the unit in full ("15,600 ليرة سورية" / "SYP 15,600", the product
 * page, owner's decision). Nothing before the first exchange rate.
 */
export function SypAmount({ value, long = false, className }: { value: Syp | undefined; long?: boolean; className?: string }) {
  const t = useTranslations("Product");
  const amount = formatSyp(value);
  if (!amount) return null;
  // The long form reads in the page's direction; the short one keeps its left-to-right look (cards).
  if (long) return <span className={className}>{t("sypLong", { amount })}</span>;
  return (
    <span dir="ltr" className={className}>
      {t("syp", { amount })}
    </span>
  );
}
