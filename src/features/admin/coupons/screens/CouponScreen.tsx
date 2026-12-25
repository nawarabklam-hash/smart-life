import { TicketPercent } from "lucide-react";
import { BackLink } from "@/components/admin/BackLink";
import { Badge } from "@/components/admin/Badge";
import { FreshOnVisit } from "@/components/admin/FreshOnVisit";
import { SectionHeader } from "@/components/admin/SectionHeader";
import { adminT } from "@/features/admin/i18n";
import { formatCouponDiscount } from "@/lib/format";
import { CouponCode, CouponTimingBadge } from "../components/CouponBits";
import { CouponForm } from "../components/CouponForm";
import { CouponStatusToggle } from "../components/CouponStatusToggle";
import { CouponUsages } from "../components/CouponUsages";
import { DeleteCoupon } from "../components/DeleteCoupon";
import { couponId, loadForCoupons } from "../load";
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
  const id = await couponId(params);
  const pageParam = (await searchParams).page;
  const page = Math.max(1, Number.parseInt(Array.isArray(pageParam) ? (pageParam[0] ?? "1") : (pageParam ?? "1"), 10) || 1);

  const [coupon, usages, categories] = await loadForCoupons((token) =>
    Promise.all([getCoupon(token, id), listCouponUsages(token, id, page), listCategories(token)]),
  );
  const now = new Date().toISOString();

  return (
    <div data-page="themed" className="animate-page-in space-y-5">
      <SectionHeader
        icon={TicketPercent}
        title={<CouponCode code={coupon.code ?? ""} />}
        back={<BackLink list="/admin/coupons" label={t("back")} />}
        description={coupon.is_active ? t("status.activeHint") : t("status.stoppedHint")}
        meta={
          <>
            <Badge tone="marketing" className="font-latin">
              <span dir="ltr">{formatCouponDiscount(coupon)}</span>
            </Badge>
            <Badge tone={coupon.is_active ? "success" : "neutral"} dot>
              {coupon.is_active ? t("active") : t("inactive")}
            </Badge>
            <CouponTimingBadge coupon={coupon} now={now} />
          </>
        }
        actions={
          <>
            <CouponStatusToggle id={coupon.id} active={coupon.is_active ?? false} />
            {/* Delete only for a coupon nobody used; a used one is stopped instead. */}
            {coupon.uses_count === 0 ? <DeleteCoupon id={coupon.id} code={coupon.code ?? ""} /> : null}
          </>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
        <FreshOnVisit>
          <CouponForm coupon={coupon} categories={categories} />
        </FreshOnVisit>
        <CouponUsages couponId={coupon.id} usages={usages} />
      </div>
    </div>
  );
}
