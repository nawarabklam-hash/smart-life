import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { buttonVariants } from "@/components/admin/ui/button";
import { Logo } from "@/components/ui/Logo";
import { adminT } from "@/features/admin/i18n";
import { formatDateTime, formatPrice, formatRate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { PrintButton } from "../components/PrintButton";
import { Syp } from "../components/Syp";
import { loadOrder } from "../load-order";

/**
 * The delivery slip that goes with the order (SRS §6.4), sized for A5: store logo, order number and
 * date, customer with phone and address, the lines, the amounts, the payment method and
 * "delivery fees as agreed". Every amount in dollars and then in new Syrian pounds, like the store,
 * with the rate saved on the order (FX1, owner's decision); an order without pounds shows dollars only.
 * The preferred place and the customer's notes are added when present
 * (owner's decision): the courier needs them and the slip is often all they carry. A delivery note, not a tax invoice. The buttons above it are screen only.
 */
export async function OrderPrintScreen({ params }: { params: Promise<{ id: string }> }) {
  const order = await loadOrder(params);
  const t = adminT("Order.print");
  const tItems = adminT("Order.items");
  const tOrders = adminT("Orders");
  const { delivery, customer } = order;
  const address = [delivery.governorate_name, delivery.district_name, delivery.address_line].filter(Boolean).join("، ");
  const discount = Number(order.discount_total) > 0;

  return (
    <div className="min-h-dvh bg-muted/60 px-4 py-6 print:min-h-0 print:bg-transparent print:p-0">
      <div className="mx-auto mb-5 flex max-w-[148mm] flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href={`/admin/orders/${order.id}`}
          className={cn(buttonVariants({ variant: "outline" }), "h-11 gap-1.5 rounded-lg px-4 text-[0.9375rem]")}
        >
          <ArrowRight className="size-4.5" aria-hidden />
          {t("back")}
        </Link>
        <span className="text-sm text-soft-foreground">{t("hint")}</span>
        <PrintButton label={t("print")} />
      </div>

      <article className="mx-auto max-w-[148mm] space-y-5 rounded-xl bg-background p-6 text-sm/6 shadow-sm ring-1 ring-foreground/10 print:max-w-none print:rounded-none print:p-0 print:shadow-none print:ring-0">
        <header className="flex items-start justify-between gap-4 border-b pb-4">
          <Logo className="h-14" />
          <div className="text-end">
            <h1 className="text-lg/7 font-semibold">{t("title")}</h1>
            <p>
              <span className="text-soft-foreground">{t("number")}: </span>
              <bdi dir="ltr" className="font-mono font-semibold">
                {order.number}
              </bdi>
            </p>
            <p>
              <span className="text-soft-foreground">{t("date")}: </span>
              {formatDateTime(order.submitted_at)}
            </p>
          </div>
        </header>

        <section className="grid gap-1">
          <h2 className="font-semibold">{t("customer")}</h2>
          <p className="text-base font-medium">{customer.name}</p>
          <p>
            <span className="text-soft-foreground">{t("phone")}: </span>
            <bdi dir="ltr" className="tabular-nums">
              {customer.phone}
            </bdi>
          </p>
          <p>
            <span className="text-soft-foreground">{t("address")}: </span>
            {address}
          </p>
          {delivery.preferred_place ? (
            <p>
              <span className="text-soft-foreground">{t("preferredPlace")}: </span>
              {delivery.preferred_place}
            </p>
          ) : null}
          {delivery.notes ? (
            <p className="whitespace-pre-line">
              <span className="text-soft-foreground">{t("notes")}: </span>
              {delivery.notes}
            </p>
          ) : null}
        </section>

        <table className="w-full border-collapse">
          <thead>
            <tr className="border-b text-soft-foreground">
              <th className="py-2 text-start font-medium">{t("product")}</th>
              <th className="w-14 py-2 text-center font-medium">{t("qty")}</th>
              <th className="w-28 py-2 text-end font-medium">{t("amount")}</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((item, index) => (
              <tr key={`${item.product_id ?? "deleted"}-${index}`} className="border-b align-top break-inside-avoid">
                <td className="py-2">
                  <p className="font-medium">{item.product_name || tItems("deleted")}</p>
                  {item.variant_label ? <p className="text-soft-foreground">{item.variant_label}</p> : null}
                </td>
                <td className="py-2 text-center tabular-nums">{item.qty}</td>
                <td className="py-2">
                  <div className="grid justify-items-end">
                    <bdi dir="ltr" className="font-latin tabular-nums">
                      {formatPrice(item.line_total)}
                    </bdi>
                    <Syp value={item.line_total_syp} className="text-xs text-soft-foreground" />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <dl className="grid gap-1">
          {discount ? (
            <>
              <Row label={tItems("subtotal")} value={formatPrice(order.subtotal)} syp={order.subtotal_syp} />
              <Row
                label={order.coupon?.code ? tItems("coupon", { code: order.coupon.code, pct: order.coupon.pct ?? "" }) : tItems("discount")}
                value={`-${formatPrice(order.discount_total)}`}
                syp={order.discount_total_syp}
                negative
              />
            </>
          ) : null}
          <div className={cn("flex items-start justify-between gap-4 text-base font-semibold", discount && "border-t pt-2")}>
            <dt>{tItems("total")}</dt>
            <dd className="grid justify-items-end">
              <span dir="ltr" className="font-latin tabular-nums">
                {formatPrice(order.total)}
              </span>
              <Syp value={order.total_syp} />
            </dd>
          </div>
          {order.exchange_rate ? (
            <p className="text-xs text-soft-foreground">{tItems("rate", { rate: formatRate(order.exchange_rate) })}</p>
          ) : null}
        </dl>

        <footer className="space-y-1 border-t pt-4">
          <p>
            <span className="text-soft-foreground">{t("payment")}: </span>
            <span className="font-medium">{tOrders(`payment.${order.payment_method}`)}</span>
          </p>
          <p className="font-medium">{t("deliveryFee")}</p>
        </footer>
      </article>
    </div>
  );
}

function Row({ label, value, syp, negative }: { label: string; value: string; syp: string | null | undefined; negative?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <dt className="text-soft-foreground">{label}</dt>
      <dd className="grid justify-items-end">
        <span dir="ltr" className="font-latin tabular-nums">
          {value}
        </span>
        <Syp value={syp} negative={negative} className="text-xs text-soft-foreground" />
      </dd>
    </div>
  );
}
