"use client";

import { LoaderCircle, Package } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect } from "react";
import { SypPrice } from "@/components/product/Price";
import { ApiImage } from "@/components/ui/ApiImage";
import { card, pageBlock } from "@/components/ui/card-styles";
import { buttonStyles } from "@/components/ui/button-styles";
import { Link, useRouter } from "@/i18n/navigation";
import { isApiError } from "@/lib/api/errors";
import type { OrderSummary } from "@/lib/api/types";
import { formatStoreDate } from "@/lib/format";
import { links } from "@/lib/links";
import { cn } from "@/lib/utils";
import { useMyOrders } from "../hooks";
import { PaymentMethodLabel } from "./PaymentMethodLabel";
import { StatusBadge } from "./StatusBadge";

/**
 * /account/orders (owner's orders spec): the customer's orders as cards, newest first (contract),
 * two columns on desktop, 12 at a time with "Show more". Read through the BFF on the client.
 */
export function OrdersList() {
  const t = useTranslations("Orders.list");
  const router = useRouter();
  const orders = useMyOrders();
  const unauthenticated = isApiError(orders.error) && orders.error.status === 401;

  // The session ended while the page was open: sign in again, then back here.
  useEffect(() => {
    if (unauthenticated) router.replace(links.login(links.accountOrders()));
  }, [unauthenticated, router]);

  if (orders.isPending) return <OrdersSkeleton label={t("loading")} />;
  if (orders.isError && !orders.data) {
    return (
      <div className="py-16 text-center">
        <p className="text-sm text-fg-muted">{t("loadError")}</p>
        <button type="button" onClick={() => void orders.refetch()} className={buttonStyles({ variant: "secondary", className: "mt-4" })}>
          {t("retry")}
        </button>
      </div>
    );
  }

  const list = orders.data.pages.flatMap((page) => page.data);
  if (list.length === 0) return <NoOrders />;

  return (
    <div className="flex flex-col gap-5">
      <ul className="grid gap-3 lg:grid-cols-2 lg:gap-4">
        {list.map((order) => (
          <li key={order.number}>
            <OrderCard order={order} />
          </li>
        ))}
      </ul>
      {orders.hasNextPage ? (
        <button
          type="button"
          onClick={() => void orders.fetchNextPage()}
          disabled={orders.isFetchingNextPage}
          className={buttonStyles({ variant: "secondary", className: "self-center" })}
        >
          {orders.isFetchingNextPage ? <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" aria-hidden /> : null}
          {t("more")}
        </button>
      ) : null}
    </div>
  );
}

/**
 * One order: number and status, date and item count, then product thumbnails and the total.
 * The whole card opens the order. "+N" counts every product without a thumbnail here, also one that
 * has no picture. Payment method fills the preview when there are no thumbnails.
 */
function OrderCard({ order }: { order: OrderSummary }) {
  const t = useTranslations("Orders.list");
  const locale = useLocale() as "ar" | "en";
  const thumbnails = order.thumbnails ?? [];
  const remaining = Math.max(0, (order.line_count ?? 0) - thumbnails.length);
  return (
    <Link
      href={links.accountOrder(order.number)}
      className={cn(
        card,
        "flex flex-col gap-3 p-4 transition-colors hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
        order.status === "RECEIPT_REJECTED" && "border-danger-border",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-base font-bold" dir="ltr">
            <bdi>{order.number}</bdi>
          </p>
          <p className="mt-1 text-[11px] text-fg-muted">
            <time dateTime={order.submitted_at}>{formatStoreDate(order.submitted_at, locale)}</time>
            {" · "}
            {t("items", { count: order.item_count })}
          </p>
        </div>
        <StatusBadge status={order.status} />
      </div>
      <div className="flex items-center justify-between gap-3">
        {thumbnails.length > 0 ? (
          <div className="flex flex-wrap items-center gap-1.5">
            {thumbnails.map((image, index) => (
              <span key={`${image.sm}-${index}`} aria-hidden className="size-9 overflow-hidden rounded-md border border-border bg-surface-muted">
                <ApiImage image={image} alt="" sizes="36px" className="size-full object-contain" />
              </span>
            ))}
            {remaining > 0 ? (
              <span className="grid size-9 place-items-center rounded-md bg-surface-muted text-xs font-semibold text-fg-muted">
                <span aria-hidden dir="ltr">+{remaining}</span>
                <span className="sr-only">{t("moreProducts", { count: remaining })}</span>
              </span>
            ) : null}
          </div>
        ) : (
          <PaymentMethodLabel method={order.payment_method} className="text-[13px] text-fg-muted" />
        )}
        <SypPrice
          value={order.total_syp}
          short
          className={cn("text-base font-bold whitespace-nowrap", order.status === "CANCELLED" && "text-fg-muted")}
        />
      </div>
    </Link>
  );
}

function NoOrders() {
  const t = useTranslations("Orders.list");
  return (
    <div className={cn(card, "flex flex-col items-center px-4 py-14 text-center")}>
      <span className="grid size-20 place-items-center rounded-full bg-brand-soft text-primary-on-soft">
        <Package className="size-9" aria-hidden />
      </span>
      <p className="mt-5 text-lg font-bold">{t("empty")}</p>
      <Link href={links.home()} className={buttonStyles({ className: "mt-6" })}>
        {t("shop")}
      </Link>
    </div>
  );
}

/** While the orders load: card shapes, the same grid. */
export function OrdersSkeleton({ label }: { label: string }) {
  return (
    <div role="status" aria-label={label} className="grid gap-3 lg:grid-cols-2 lg:gap-4">
      {[0, 1, 2, 3].map((index) => (
        <div key={index} className={cn(pageBlock, "h-30 rounded-gallery")} />
      ))}
    </div>
  );
}
