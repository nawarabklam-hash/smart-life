import { CreditCard, ShieldCheck } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import type { PaymentMethod } from "@/lib/api/types";
import { links } from "@/lib/links";

/**
 * Two info lines under "Add to cart" (owner's product spec): how to pay, from the store's payment
 * methods (settings), and the warranty with a link to the warranty page when that page is shown.
 * Each line disappears when it has nothing to say.
 */
export async function ProductDetails({
  locale,
  paymentMethods,
  warranty,
  warrantyPage,
}: {
  locale: AppLocale;
  paymentMethods: PaymentMethod[];
  warranty: string | null | undefined;
  warrantyPage: boolean;
}) {
  const t = await getTranslations("Product");
  // "شام كاش أو عند التوصيل" / "Sham Cash or cash on delivery", in the server's order.
  const methods = new Intl.ListFormat(locale, { type: "disjunction" }).format(paymentMethods.map((method) => t(`paymentMethods.${method}`)));

  return (
    <ul className="space-y-2.5 text-sm">
      {paymentMethods.length > 0 ? (
        <li className="flex items-start gap-2">
          <CreditCard className="mt-0.5 size-4.5 shrink-0 text-primary" aria-hidden />
          <span>
            <span className="font-semibold">{t("payment")}</span> {methods}
          </span>
        </li>
      ) : null}
      {warranty ? (
        <li className="flex items-start gap-2">
          <ShieldCheck className="mt-0.5 size-4.5 shrink-0 text-primary" aria-hidden />
          <span>
            <span className="font-semibold">{t("warranty")}</span> {warranty}
            {warrantyPage ? (
              <>
                {" · "}
                <Link href={links.page("warranty")} className="font-medium text-primary underline underline-offset-2 hover:text-primary-hover">
                  {t("warrantyLink")}
                </Link>
              </>
            ) : null}
          </span>
        </li>
      ) : null}
    </ul>
  );
}
