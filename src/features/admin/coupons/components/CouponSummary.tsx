"use client";

import { useTranslations } from "next-intl";
import { formatCount, formatDate, formatDateRange, formatPct, formatPrice } from "@/lib/format";
import { pctSchema, type CouponForm } from "../schemas";

const money = /^\d{1,8}(\.\d{1,2})?$/;

/**
 * The coupon in one sentence (owner's design), rebuilt from the form as it is typed: "خصم 10% على
 * كل المتجر، للطلبات فوق $50.00، مرة وحدة لكل زبون، خلال 1 – 31 كانون الأول 2026." Only the values
 * typed, formatted: nothing is computed. A part with a wrong value is left out.
 */
export function CouponSummary({
  values,
  categoryName,
  showStatus,
}: {
  values: CouponForm;
  categoryName: string | undefined;
  /** New coupons: say when it will be created stopped. */
  showStatus: boolean;
}) {
  const t = useTranslations("Coupons.form.summary");
  const pct = values.pct.trim();
  const amount = values.amount.trim();
  const ready = values.type === "fixed" ? money.test(amount) && Number(amount) > 0 : pctSchema.safeParse(pct).success;
  if (!ready) return <p className="text-sm/6 text-soft-foreground">{t("empty")}</p>;

  const cap = values.max_discount.trim();
  const parts = [
    values.type === "fixed"
      ? t("discountFixed", { amount: formatPrice(amount) })
      : cap && money.test(cap)
        ? t("discountCapped", { pct: formatPct(pct), cap: formatPrice(cap) })
        : t("discount", { pct: formatPct(pct) }),
  ];
  parts[0] += ` ${values.scope === "category" ? t("category", { name: categoryName ?? t("noCategory") }) : t("all")}`;

  const min = values.min_subtotal.trim();
  if (min && money.test(min)) parts.push(t("min", { amount: formatPrice(min) }));
  if (values.once_per_customer) parts.push(t("once"));
  if (values.applies_to === "all") parts.push(t("traders"));
  if (/^[1-9]\d{0,8}$/.test(values.max_uses)) parts.push(t("maxUses", { count: formatCount(Number(values.max_uses)) }));

  const { starts_on: from, ends_on: to } = values;
  if (from && to && from <= to) parts.push(t("range", { range: formatDateRange(from, to) }));
  else if (from && !to) parts.push(t("from", { date: formatDate(from) }));
  else if (!from && to) parts.push(t("until", { date: formatDate(to) }));
  else if (!from && !to) parts.push(t("noEnd"));

  return (
    <p className="text-sm/6 text-foreground">
      {`${parts.join("، ")}.`}
      {showStatus && !values.is_active ? <span className="text-soft-foreground"> {t("stopped")}</span> : null}
    </p>
  );
}
