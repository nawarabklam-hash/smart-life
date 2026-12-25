import Link from "next/link";
import { ArrowRight, ShieldAlert } from "lucide-react";
import { buttonVariants } from "@/components/admin/ui/button";
import { Logo } from "@/components/ui/Logo";
import { adminLocale, adminT } from "@/features/admin/i18n";
import { getPublicSettings } from "@/features/settings/services";
import { formatCouponDiscount, formatDateTime, formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import { PrintButton } from "../components/PrintButton";
import { Syp } from "../components/Syp";
import { loadOrder } from "../load-order";
import type { AdminOrderDetail } from "../schemas";

/** Pounds under a dollar amount on the slip. */
const sypLine = "text-xs text-soft-foreground";

/**
 * The delivery slip that goes with the order (SRS §6.4), sized for A5: logo with the store's phone,
 * the order number and date, the customer (phone large), the amount to collect, the lines and
 * the amounts (dollars, then the order's own pounds, FX1), the payment method, the delivery notes, and
 * lines for the receiver's signature and the date. A delivery note, not a tax invoice.
 * A cancelled or fraud order says so in red on screen, asks before printing, and a cancelled one
 * prints with a large "ملغى" across the sheet. The buttons above it are screen only.
 */
export async function OrderPrintScreen({ params }: { params: Promise<{ id: string }> }) {
  const [{ order }, settings] = await Promise.all([loadOrder(params), getPublicSettings(adminLocale).catch(() => null)]);
  const t = adminT("Order.print");
  const tItems = adminT("Order.items");
  const tOrders = adminT("Orders");
  const { delivery, customer } = order;
  const address = [delivery.governorate_name, delivery.district_name, delivery.address_line].filter(Boolean).join("، ");
  const discount = Number(order.discount_total) > 0;
  const hasFee = order.delivery_fee != null;
  const cancelled = order.status === "CANCELLED";
  const warn = cancelled || order.is_fraud;
  const storePhone = settings?.store.phone ?? settings?.store.whatsapp;

  return (
    <div className="min-h-dvh bg-muted/60 px-4 py-6 print:min-h-0 print:bg-transparent print:p-0">
      <div className="mx-auto mb-5 max-w-[148mm] space-y-3 print:hidden">
        {warn ? (
          <div role="alert" className="space-y-1 rounded-xl border border-danger-line bg-danger-soft px-4 py-3 text-sm/6 font-semibold text-danger">
            {cancelled ? (
              <p className="flex items-start gap-2">
                <ShieldAlert className="mt-0.5 size-4.5 shrink-0" aria-hidden />
                {t("cancelledAlert")}
              </p>
            ) : null}
            {order.is_fraud ? (
              <p className="flex items-start gap-2">
                <ShieldAlert className="mt-0.5 size-4.5 shrink-0" aria-hidden />
                {t("fraudAlert")}
              </p>
            ) : null}
          </div>
        ) : null}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href={`/admin/orders/${order.id}`}
            className={cn(buttonVariants({ variant: "outline" }), "h-11 gap-1.5 rounded-lg bg-card px-4 text-[0.9375rem]")}
          >
            <ArrowRight className="size-4.5" aria-hidden />
            {t("back")}
          </Link>
          <span className="text-sm text-soft-foreground">{t("hint")}</span>
          <PrintButton
            label={t("print")}
            confirm={
              warn
                ? {
                    title: cancelled ? t("confirmTitle") : t("confirmFraudTitle"),
                    text: cancelled ? t("confirmText") : t("confirmFraudText"),
                    submit: t("confirmSubmit"),
                  }
                : undefined
            }
          />
        </div>
      </div>

      <article className="relative mx-auto max-w-[148mm] space-y-5 overflow-hidden rounded-xl bg-card p-6 text-sm/6 shadow-sm ring-1 ring-foreground/10 print:max-w-none print:overflow-visible print:rounded-none print:p-0 print:shadow-none print:ring-0">
        {cancelled ? (
          <span
            aria-hidden
            className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center text-[7rem] font-bold text-danger/15 select-none print:fixed"
          >
            <span className="-rotate-30">{t("watermark")}</span>
          </span>
        ) : null}

        <header className="flex items-start justify-between gap-4 border-b border-line pb-4">
          <div className="space-y-1">
            <Logo className="h-12" />
            {storePhone ? (
              <p className="text-xs text-soft-foreground">
                {t("storePhone")}:{" "}
                <bdi dir="ltr" className="font-semibold text-foreground tabular-nums">
                  {storePhone}
                </bdi>
              </p>
            ) : null}
          </div>
          <div className="text-end">
            <h1 className="text-lg/7 font-semibold">{t("title")}</h1>
            <p>
              <span className="text-soft-foreground">{t("number")}: </span>
              <bdi dir="ltr" className="font-semibold tabular-nums">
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
          <p className="flex flex-wrap items-baseline gap-x-1.5">
            <span className="text-soft-foreground">{t("phone")}:</span>
            <bdi dir="ltr" className="text-base font-bold tabular-nums">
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
        </section>

        {cancelled ? null : <CollectBox order={order} />}

        <table className="w-full border-collapse">
          <thead>
            <tr className="border-b border-line text-soft-foreground">
              <th className="py-2 text-start font-medium">{t("product")}</th>
              <th className="w-14 py-2 text-center font-medium">{t("qty")}</th>
              <th className="w-28 py-2 text-end font-medium">{t("amount")}</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((item, index) => (
              <tr key={`${item.product_id ?? "deleted"}-${index}`} className="border-b border-line align-top break-inside-avoid">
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
                    <Syp value={item.line_total_syp} className={sypLine} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <dl className="grid gap-1">
          {discount || hasFee ? <Row label={tItems("subtotal")} value={formatPrice(order.subtotal)} syp={order.subtotal_syp} /> : null}
          {discount ? (
            <>
              <Row
                label={
                  order.coupon?.code
                    ? tItems("coupon", { code: order.coupon.code, pct: formatCouponDiscount(order.coupon) })
                    : tItems("discount")
                }
                value={`-${formatPrice(order.discount_total)}`}
                syp={order.discount_total_syp}
                negative
              />
            </>
          ) : null}
          {order.delivery_fee != null ? (
            <Row
              label={tItems("delivery")}
              value={Number(order.delivery_fee) === 0 ? tItems("deliveryFree") : formatPrice(order.delivery_fee)}
              syp={Number(order.delivery_fee) === 0 ? null : order.delivery_fee_syp}
            />
          ) : null}
          <div className={cn("flex items-start justify-between gap-4 text-base font-semibold", (discount || hasFee) && "border-t border-line pt-2")}>
            <dt>{tItems("total")}</dt>
            <dd className="grid justify-items-end">
              <bdi dir="ltr" className="font-latin tabular-nums">
                {formatPrice(order.total)}
              </bdi>
              <Syp value={order.total_syp} className="text-sm" />
            </dd>
          </div>
        </dl>

        <footer className="space-y-3 border-t border-line pt-4">
          <div className="space-y-1">
            <p>
              <span className="text-soft-foreground">{t("payment")}: </span>
              <span className="font-medium">{tOrders(`payment.${order.payment_method}`)}</span>
            </p>
            <p className="font-medium">{t("deliveryFee")}</p>
          </div>
          {delivery.notes ? (
            <div>
              <p className="font-semibold">{t("deliveryNotes")}</p>
              <p className="whitespace-pre-line">{delivery.notes}</p>
            </div>
          ) : null}
          <div className="grid grid-cols-[1fr_auto] gap-6 pt-4">
            <p className="flex items-end gap-2">
              <span className="shrink-0">{t("signature")}</span>
              <span aria-hidden className="mb-1 flex-1 border-b border-dashed border-foreground/60" />
            </p>
            <p className="flex w-40 items-end gap-2">
              <span className="shrink-0">{t("receivedOn")}</span>
              <span aria-hidden className="mb-1 flex-1 border-b border-dashed border-foreground/60" />
            </p>
          </div>
        </footer>
      </article>
    </div>
  );
}

/**
 * What the courier collects (owner's design), in a 2px box: cash on delivery shows the total, pounds
 * large and dollars under it (dollars alone for an order without pounds). ShamCash is paid by
 * transfer: "paid, nothing to collect" once the receipt is accepted, else a warning not to deliver.
 */
function CollectBox({ order }: { order: AdminOrderDetail }) {
  const t = adminT("Order.print");

  if (order.payment_method === "shamcash") {
    const waiting = order.status === "PENDING_RECEIPT_REVIEW" || order.status === "RECEIPT_REJECTED";
    return (
      <section className={cn("rounded-lg border-2 px-4 py-3", waiting ? "border-danger text-danger" : "border-foreground")}>
        <p className="text-base font-bold">{waiting ? t("awaitingPayment") : t("paid")}</p>
        <p className={cn("text-xs", waiting ? "" : "text-soft-foreground")}>{waiting ? t("awaitingPaymentHint") : t("paidHint")}</p>
      </section>
    );
  }

  return (
    <section className="flex items-center justify-between gap-4 rounded-lg border-2 border-foreground px-4 py-3">
      <p className="font-semibold">{t("collect")}</p>
      <div className="grid justify-items-end">
        {order.total_syp ? (
          <>
            <Syp value={order.total_syp} className="text-[1.375rem]/[1.3] font-bold" />
            <bdi dir="ltr" className="font-latin text-sm text-soft-foreground tabular-nums">
              {formatPrice(order.total)}
            </bdi>
          </>
        ) : (
          <bdi dir="ltr" className="font-latin text-[1.375rem]/[1.3] font-bold tabular-nums">
            {formatPrice(order.total)}
          </bdi>
        )}
      </div>
    </section>
  );
}

function Row({ label, value, syp, negative }: { label: string; value: string; syp: string | null | undefined; negative?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <dt className="text-soft-foreground">{label}</dt>
      <dd className="grid justify-items-end">
        <bdi dir="ltr" className="font-latin tabular-nums">
          {value}
        </bdi>
        <Syp value={syp} negative={negative} className={sypLine} />
      </dd>
    </div>
  );
}
