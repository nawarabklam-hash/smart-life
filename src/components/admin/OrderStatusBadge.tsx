"use client";

import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import type { components } from "@/lib/api/schema";

type OrderStatus = components["schemas"]["OrderStatus"];

/**
 * Colour by what the status asks of the team, meaning colours only (owner's system): amber waits for
 * an action, info blue is confirmed, being prepared or on the road, green is done, red went wrong,
 * neutral grey is closed. Every tone passes 4.5:1 (admin.css).
 */
export const orderStatusTone: Record<OrderStatus, string> = {
  PENDING_RECEIPT_REVIEW: "bg-warning-soft text-warning",
  PENDING_CONFIRMATION: "bg-warning-soft text-warning",
  RECEIPT_REJECTED: "bg-danger-soft text-danger",
  CONFIRMED: "bg-info-soft text-info",
  PREPARING: "bg-info-soft text-info",
  OUT_FOR_DELIVERY: "bg-info-soft text-info",
  DELIVERED: "bg-success-soft text-success",
  CANCELLED: "bg-tab-count text-chip-ink",
};

export function OrderStatusBadge({ status, className }: { status: OrderStatus; className?: string }) {
  const t = useTranslations("Orders.status");
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-full px-2.5 py-[3px] text-xs/[1.4] font-semibold whitespace-nowrap",
        orderStatusTone[status],
        className,
      )}
    >
      {t(status)}
    </span>
  );
}
