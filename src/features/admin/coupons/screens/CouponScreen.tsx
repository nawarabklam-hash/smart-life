import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { adminT } from "@/features/admin/i18n";
import { formatPct } from "@/lib/format";
import { cn } from "@/lib/utils";
import { CouponForm } from "../components/CouponForm";
import { CouponStatusToggle } from "../components/CouponStatusToggle";
import { CouponUsages } from "../components/CouponUsages";
import { DeleteCoupon } from "../components/DeleteCoupon";
import { couponId, couponsToken } from "../load";
import { getCoupon, listCategories, listCouponUsages } from "../services";

type SearchParams = Record<string, string | string[] | undefined>;

/**
 * /admin/coupons/{id} (SRS §6.9): the coupon's fields (SRS §5.3) to edit, and the orders that used
 * it with their statuses. Wide screens put the usages beside the form.
 */
export async function CouponScreen({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const t = adminT("Coupons");
  const token = await couponsToken();
  const id = await couponId(params);
  const pageParam = (await searchParams).page;
  const page = Math.max(1, Number.parseInt(Array.isArray(pageParam) ? (pageParam[0] ?? "1") : (pageParam ?? "1"), 10) || 1);

  const [coupon, usages, categories] = await Promise.all([
    getCoupon(token, id),
    listCouponUsages(token, id, page),
    listCategories(token),
  ]);

  return (
    <div className="space-y-5">
      <header className="space-y-3">
        <Link href="/admin/coupons" className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
          <ArrowRight className="size-4" aria-hidden />
          {t("back")}
        </Link>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <h1 className="text-2xl/8 font-semibold">
            <bdi dir="ltr" className="font-mono">
              {coupon.code}
            </bdi>
          </h1>
          <span dir="ltr" className="font-latin text-lg font-semibold text-primary">
            {formatPct(coupon.pct ?? "")}
          </span>
          <span
            className={cn(
              "inline-flex h-7 items-center rounded-full px-3 text-sm/none font-semibold",
              coupon.is_active ? "bg-success-soft text-success" : "bg-muted text-soft-foreground",
            )}
          >
            {coupon.is_active ? t("active") : t("inactive")}
          </span>
          <div className="flex w-full items-start gap-2 sm:ms-auto sm:w-auto">
            <CouponStatusToggle id={coupon.id} active={coupon.is_active ?? false} />
            {/* Delete only for a coupon nobody used; a used one is stopped instead. */}
            {coupon.uses_count === 0 ? <DeleteCoupon id={coupon.id} code={coupon.code ?? ""} /> : null}
          </div>
        </div>
        <p className="text-sm text-soft-foreground">{coupon.is_active ? t("status.activeHint") : t("status.stoppedHint")}</p>
      </header>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
        <CouponForm coupon={coupon} categories={categories} />
        <CouponUsages couponId={coupon.id} usages={usages} />
      </div>
    </div>
  );
}
