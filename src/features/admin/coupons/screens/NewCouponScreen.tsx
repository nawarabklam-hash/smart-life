import Link from "next/link";
import { ArrowRight } from "lucide-react";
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
        <Link href="/admin/coupons" className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
          <ArrowRight className="size-4" aria-hidden />
          {t("back")}
        </Link>
        <h1 className="text-2xl/8 font-semibold">{t("new")}</h1>
      </header>
      <CouponForm categories={categories} />
    </div>
  );
}
