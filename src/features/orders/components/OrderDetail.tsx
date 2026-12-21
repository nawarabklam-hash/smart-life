"use client";

import { Clock, LoaderCircle, RotateCcw } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState, type ReactNode } from "react";
import { BrandIcon } from "@/components/ui/BrandIcon";
import { ReceiptPicker } from "@/components/order/ReceiptPicker";
import { SypPrice } from "@/components/product/Price";
import { ApiImage } from "@/components/ui/ApiImage";
import { buttonStyles } from "@/components/ui/button-styles";
import { FullscreenDialog } from "@/components/ui/FullscreenDialog";
import { Notice } from "@/components/ui/Notice";
import { useReceipt } from "@/hooks/use-receipt";
import { Link } from "@/i18n/navigation";
import { isApiError } from "@/lib/api/errors";
import type { Order } from "@/lib/api/types";
import { formatStoreDateTime } from "@/lib/format";
import { links, whatsappLink } from "@/lib/links";
import { cn } from "@/lib/utils";
import { useOrder, useReceiptUrl, useUploadReceipt } from "../hooks";
import { CancelOrderButton } from "./CancelOrder";
import { OrderTimeline } from "./OrderTimeline";
import { PaymentMethodLabel } from "./PaymentMethodLabel";
import { StatusBadge } from "./StatusBadge";

/**
 * A part of the order page (owner's orders spec). Phones: one column, the parts split by a thick
 * light grey line (8px) across the screen. Desktop: each part a card.
 */
function Part({ title, children, className }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <section
      className={cn(
        "border-surface-muted py-4 max-lg:-mx-4 max-lg:border-b-8 max-lg:px-4 lg:rounded-2xl lg:border lg:border-border lg:bg-surface lg:p-5",
        className,
      )}
    >
      {title ? <h2 className="mb-3 text-base font-bold">{title}</h2> : null}
      {children}
    </section>
  );
}

/**
 * /account/orders/{number}: the order the server rendered, kept fresh on the client (cancelling or
 * a new receipt puts the server's new copy in its place). Phones: alert, timeline, products, then
 * payment, address and the buttons. Desktop: the same in two columns, the second one 360px.
 */
export function OrderDetail({ initial, whatsapp }: { initial: Order; whatsapp: string | null }) {
  const t = useTranslations("Orders");
  const locale = useLocale() as "ar" | "en";
  const { data: order } = useOrder(initial);
  const contact = whatsappLink(whatsapp);
  const message = t("whatsappMessage", { number: order.number });

  return (
    <div className="flex flex-col">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 pb-4 max-lg:-mx-4 max-lg:border-b-8 max-lg:border-surface-muted max-lg:px-4 lg:pb-6">
        <div className="min-w-0">
          <h1 className="text-xl font-bold max-lg:sr-only lg:text-2xl" dir="ltr">
            <span className="sr-only">{t("detail.numberLabel")} </span>
            <bdi>{order.number}</bdi>
          </h1>
          <p className="mt-1 text-sm text-fg-muted">
            <time dateTime={order.submitted_at}>{formatStoreDateTime(order.submitted_at, locale)}</time>
          </p>
        </div>
        <StatusBadge status={order.status} />
      </div>

      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_22.5rem] lg:items-start lg:gap-x-8">
        <div className="flex flex-col lg:gap-4">
          <StatusAlert order={order} />
          <Part title={t("detail.timeline")}>
            <OrderTimeline order={order} />
          </Part>
          <Part title={t("detail.items", { count: order.items.length })}>
            <ul className="flex flex-col divide-y divide-border">
              {order.items.map((item, index) => (
                <li key={`${item.product_id ?? "x"}-${index}`}>
                  <ItemRow item={item} />
                </li>
              ))}
            </ul>
          </Part>
        </div>

        <div className="flex flex-col lg:gap-4">
          <Part title={t("detail.payment")}>
            <PaymentSummary order={order} />
          </Part>
          <Part title={t("detail.address")}>
            <dl className="flex flex-col gap-2 text-sm">
              <div>
                <dt className="sr-only">{t("detail.area")}</dt>
                <dd className="font-semibold">
                  {order.delivery.district_name
                    ? t("detail.areaWith", { governorate: order.delivery.governorate_name, district: order.delivery.district_name })
                    : order.delivery.governorate_name}
                </dd>
              </div>
              <div>
                <dt className="sr-only">{t("detail.line")}</dt>
                <dd>{order.delivery.address_line}</dd>
              </div>
              {order.delivery.preferred_place ? (
                <div>
                  <dt className="text-fg-muted">{t("detail.place")}</dt>
                  <dd className="mt-0.5">{order.delivery.preferred_place}</dd>
                </div>
              ) : null}
              {order.delivery.notes ? (
                <div>
                  <dt className="text-fg-muted">{t("detail.notes")}</dt>
                  <dd className="mt-0.5 whitespace-pre-line">{order.delivery.notes}</dd>
                </div>
              ) : null}
            </dl>
          </Part>
          {order.can_cancel || contact ? (
            <div className="flex gap-3 py-4 lg:py-0">
              {order.can_cancel ? <CancelOrderButton number={order.number} /> : null}
              {contact ? (
                <a
                  href={`${contact}?text=${encodeURIComponent(message)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonStyles({ variant: "secondary", className: "flex-1" })}
                >
                  <BrandIcon name="whatsapp" />
                  {t("detail.contact")}
                </a>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

/** First thing on the page (owner's orders spec): what the customer should know or do now. */
function StatusAlert({ order }: { order: Order }) {
  const t = useTranslations("Orders.alert");
  if (order.status === "RECEIPT_REJECTED") return <RejectedReceipt order={order} />;
  const box = (tone: "info", children: ReactNode) => (
    <div className="py-4 max-lg:-mx-4 max-lg:border-b-8 max-lg:border-surface-muted max-lg:px-4 lg:py-0">
      <Notice tone={tone} size="md">
        {children}
      </Notice>
    </div>
  );
  if (order.status === "PENDING_RECEIPT_REVIEW") return box("info", t("reviewing"));
  if (order.status === "CANCELLED" && order.refund_notice) return box("info", t("refund"));
  return null;
}

/** The latest rejected receipt's reason (receipts are kept in the order they were sent). */
function rejectReason(order: Order): string | null {
  const rejected = order.receipts.filter((receipt) => receipt.status === "rejected");
  const latest = rejected.sort((a, b) => a.created_at.localeCompare(b.created_at)).at(-1);
  return latest?.reject_reason ?? null;
}

/**
 * A rejected receipt: why, and "Upload a new receipt" when the server allows it (`can_upload_receipt`).
 * The button opens the checkout's own upload area; sending it moves the order back to review.
 */
function RejectedReceipt({ order }: { order: Order }) {
  const t = useTranslations("Orders.alert");
  const [open, setOpen] = useState(false);
  const receipt = useReceipt();
  const upload = useUploadReceipt(order.number);
  const reason = rejectReason(order);
  const error = isApiError(upload.error) ? upload.error : null;
  const message = error ? (error.fieldErrors.receipt?.[0] ?? (error.status === 429 ? t("throttled") : error.message || t("failed"))) : undefined;

  const send = () => {
    if (!receipt.file || upload.isPending) return;
    upload.mutate(receipt.file, { onSuccess: () => receipt.clear() });
  };

  return (
    <div className="py-4 max-lg:-mx-4 max-lg:border-b-8 max-lg:border-surface-muted max-lg:px-4 lg:py-0">
      <div role="alert" className="flex flex-col gap-3 rounded-card bg-danger-soft p-4 text-on-danger-soft">
        <div>
          <p className="text-sm font-bold">{t("rejected")}</p>
          {reason ? (
            <p className="mt-1 text-[13px]/5">
              <span className="font-semibold">{t("reason")}: </span>
              {reason}
            </p>
          ) : null}
        </div>
        {order.can_upload_receipt ? (
          open ? (
            <div className="flex flex-col gap-3 text-fg">
              <ReceiptPicker id={`order-receipt-${order.number}`} receipt={receipt} message={message} />
              <button
                type="button"
                onClick={send}
                disabled={!receipt.file || upload.isPending}
                className={buttonStyles({
                  className: cn(
                    "w-full",
                    !receipt.file && "cursor-not-allowed bg-disabled text-on-disabled hover:bg-disabled disabled:pointer-events-auto disabled:opacity-100",
                    upload.isPending && "disabled:opacity-100",
                  ),
                })}
              >
                {upload.isPending ? <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" aria-hidden /> : null}
                {upload.isPending ? t("sending") : t("send")}
              </button>
            </div>
          ) : (
            <button type="button" onClick={() => setOpen(true)} className={buttonStyles({ className: "self-start" })}>
              <RotateCcw className="size-4" aria-hidden />
              {t("upload")}
            </button>
          )
        ) : null}
      </div>
    </div>
  );
}

function ItemRow({ item }: { item: Order["items"][number] }) {
  const t = useTranslations("Orders.detail");
  const body = (
    <>
      <span className="size-11 shrink-0 overflow-hidden rounded-thumb border border-border bg-surface-muted">
        {item.image ? <ApiImage image={item.image} alt="" sizes="44px" className="size-full object-cover" /> : null}
      </span>
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 text-sm font-semibold">{item.product_name}</span>
        <span className="mt-0.5 block text-xs text-fg-muted">
          {item.variant_label ? `${item.variant_label} · ` : ""}
          <span dir="ltr">×{item.qty}</span>
        </span>
      </span>
      <SypPrice value={item.line_total_syp} short className="shrink-0 text-sm font-bold whitespace-nowrap" />
    </>
  );
  const row = "flex items-center gap-3 py-3";
  // An item whose product is gone (null slug) stays as text: nothing to open.
  return item.product_slug ? (
    <Link
      href={links.product(item.product_slug)}
      aria-label={t("openProduct", { name: item.product_name })}
      className={cn(row, "rounded-lg hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-primary")}
    >
      {body}
    </Link>
  ) : (
    <div className={row}>{body}</div>
  );
}

/** Products, delivery, discount and total, all in pounds as the server sent them; then the method. */
function PaymentSummary({ order }: { order: Order }) {
  const t = useTranslations("Orders.detail");
  const latestReceipt = [...order.receipts].sort((a, b) => a.created_at.localeCompare(b.created_at)).at(-1) ?? null;
  return (
    <div className="flex flex-col gap-3">
      <dl className="flex flex-col gap-2.5 text-sm">
        <Row label={t("subtotal")}>
          <SypPrice value={order.subtotal_syp} short className="whitespace-nowrap" />
        </Row>
        <Row label={t("delivery")}>
          {/* The contract's markers: null "set by phone", "0.00" free; never a price comparison. */}
          {order.delivery_fee == null ? (
            <span className="text-fg-muted">{t("byPhone")}</span>
          ) : Number(order.delivery_fee) === 0 ? (
            <span className="font-semibold text-success">{t("free")}</span>
          ) : (
            <SypPrice value={order.delivery_fee_syp} short className="whitespace-nowrap" />
          )}
        </Row>
        {Number(order.discount_total) > 0 ? (
          <Row label={t("discount")}>
            <span className="whitespace-nowrap text-success" dir="ltr">
              −<SypPrice value={order.discount_total_syp} short />
            </span>
          </Row>
        ) : null}
        <div className="mt-1 flex items-baseline justify-between gap-3 border-t border-border pt-3">
          <dt className="font-bold">{t("total")}</dt>
          <dd>
            <SypPrice value={order.total_syp} short className="text-[15px] font-bold whitespace-nowrap" />
          </dd>
        </div>
      </dl>
      <div className="flex items-center justify-between gap-3 border-t border-border pt-3 text-sm">
        <span className="text-fg-muted">{t("method")}</span>
        <PaymentMethodLabel method={order.payment_method} className="font-semibold" />
      </div>
      {order.payment_method === "shamcash" && latestReceipt ? <ReceiptThumb number={order.number} id={latestReceipt.id} /> : null}
    </div>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt>{label}</dt>
      <dd className="text-end">{children}</dd>
    </div>
  );
}

/** The last receipt sent, as a small picture that opens full size (a signed link, asked through the BFF). */
function ReceiptThumb({ number, id }: { number: string; id: number }) {
  const t = useTranslations("Receipt");
  const url = useReceiptUrl(number, id);
  const [open, setOpen] = useState(false);
  return (
    <div className="flex items-center gap-3 text-sm">
      {url.data ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={t("open")}
          className="size-14 shrink-0 overflow-hidden rounded-lg border border-control-border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {/* A signed, short-lived link to a private file: next/image would cache it under its own URL. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url.data} alt="" className="size-full object-cover" />
        </button>
      ) : (
        <span className="grid size-14 shrink-0 place-items-center rounded-lg border border-control-border bg-surface-muted" aria-hidden>
          {url.isError ? <Clock className="size-5 text-fg-muted" /> : <LoaderCircle className="size-5 animate-spin text-fg-muted motion-reduce:animate-none" />}
        </span>
      )}
      <span className="text-fg-muted">{url.isError ? t("unavailable") : t("title")}</span>
      {url.data ? (
        <FullscreenDialog open={open} onOpenChange={setOpen} title={t("title")} closeLabel={t("close")}>
          <div className="grid min-h-0 flex-1 place-items-center p-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={url.data} alt={t("title")} className="max-h-full max-w-full object-contain" />
          </div>
        </FullscreenDialog>
      ) : null}
    </div>
  );
}
