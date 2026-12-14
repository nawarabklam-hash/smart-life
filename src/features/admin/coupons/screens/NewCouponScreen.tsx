import { TicketPercent } from "lucide-react";
import { BackLink } from "@/components/admin/BackLink";
import { FreshOnVisit } from "@/components/admin/FreshOnVisit";
import { PageHeader } from "@/components/admin/PageHeader";
import { adminT } from "@/features/admin/i18n";
import { CouponForm } from "../components/CouponForm";
import { couponsToken } from "../load";
import { listCategories } from "../services";

/** /admin/coupons/new (SRS §5.3, §6.9). */
export async function NewCouponScreen() {
  const t = adminT("Coupons");
  const token = await couponsToken();
  const categories = await listCategories(token);

  return (
    <div data-page="themed" className="animate-page-in mx-auto max-w-3xl space-y-5">
      <PageHeader icon={TicketPercent} tone="amber" title={t("new")} back={<BackLink list="/admin/coupons" label={t("back")} />} />
      <FreshOnVisit>
        <CouponForm categories={categories} />
      </FreshOnVisit>
    </div>
  );
}
