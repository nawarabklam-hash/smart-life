"use client";

import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import type { components } from "@/lib/api/schema";

type OrderStatus = components["schemas"]["OrderStatus"];

/**
 * Colour by what the status asks of the team (owner's design): amber waits for an action, blue is
 * confirmed or being prepared, violet is on the road, green is done, red went wrong, grey is closed.
 * Every tone passes 4.5:1 (admin.css).
 */
const tone: Record<OrderStatus, string> = {
  PENDING_RECEIPT_REVIEW: "bg-warning-soft text-warning",
  PENDING_CONFIRMATION: "bg-warning-soft text-warning",
  RECEIPT_REJECTED: "bg-danger-soft text-danger",
  CONFIRMED: "bg-brand-soft text-brand-ink",
  PREPARING: "bg-brand-soft text-brand-ink",
  OUT_FOR_DELIVERY: "bg-violet-soft text-violet-ink",
  DELIVERED: "bg-success-soft text-success",
  CANCELLED: "bg-muted text-soft-foreground",
};

export function OrderStatusBadge({ status, className }: { status: OrderStatus; className?: string }) {
  const t = useTranslations("Orders.status");
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-full px-2.5 py-[3px] text-xs/[1.4] font-semibold whitespace-nowrap",
        tone[status],
        className,
      )}
    >
      {t(status)}
    </span>
  );
}
