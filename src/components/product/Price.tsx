import { useTranslations } from "next-intl";
import type { Syp } from "@/lib/api/types";
import { formatSyp } from "@/lib/format";
import { cn } from "@/lib/utils";

/*
 * Price pieces shared by the product page and the product cards. The store shows Syrian pounds only
 * (owner's decision, 2026-12-19): no dollar and no exchange rate anywhere in the store, the dollar
 * lives in the panel. The pounds come ready from the server (`*_syp`, rounded up to 10): these only
 * add thousands separators (CLAUDE.md, Store rules).
 */

/**
 * "154,690 ليرة سورية" / "SYP 154,690"; `short` on product cards (owner's category spec):
 * "154,690 ل.س". Before the server has a first exchange rate `*_syp` is null: then "price not
 * available" (never a dollar amount).
 */
export function SypPrice({ value, short = false, className }: { value: Syp | null | undefined; short?: boolean; className?: string }) {
  const t = useTranslations("Product");
  const amount = formatSyp(value);
  return <span className={className}>{amount ? t(short ? "sypShort" : "syp", { amount }) : t("priceUnavailable")}</span>;
}

/**
 * An old price, struck through. Nothing without pounds. Screen readers hear "price before discount"
 * unless `label` says otherwise (a changed cart price is not a discount: it may have gone up).
 */
export function OldPrice({
  value,
  short = false,
  label,
  className,
}: {
  value: Syp | null | undefined;
  short?: boolean;
  label?: string;
  className?: string;
}) {
  const t = useTranslations("Product");
  const amount = formatSyp(value);
  if (!amount) return null;
  return (
    <del className={cn("text-fg-muted", className)}>
      <span className="sr-only">{label ?? t("oldPrice")} </span>
      {t(short ? "sypShort" : "syp", { amount })}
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
