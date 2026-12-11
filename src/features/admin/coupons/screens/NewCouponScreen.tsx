import { BackLink } from "@/components/admin/BackLink";
import { FreshOnVisit } from "@/components/admin/FreshOnVisit";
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
    <div className="mx-auto max-w-3xl space-y-5">
      <header className="space-y-3">
        <BackLink list="/admin/coupons" label={t("back")} />
        <h1 className="text-2xl/8 font-semibold">{t("new")}</h1>
      </header>
      <FreshOnVisit>
        <CouponForm categories={categories} />
      </FreshOnVisit>
    </div>
  );
}
