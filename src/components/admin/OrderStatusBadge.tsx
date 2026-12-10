"use client";

import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import type { components } from "@/lib/api/schema";

type OrderStatus = components["schemas"]["OrderStatus"];

/**
 * Colour by what the status asks of the team: amber waits for an action, blue is in progress,
 * green is done, red went wrong, grey is closed. Every tone passes 4.5:1 (admin.css).
 */
const tone: Record<OrderStatus, string> = {
  PENDING_RECEIPT_REVIEW: "bg-warning-soft text-warning",
  PENDING_CONFIRMATION: "bg-warning-soft text-warning",
  RECEIPT_REJECTED: "bg-danger-soft text-danger",
  CONFIRMED: "bg-sidebar-accent text-info",
  PREPARING: "bg-sidebar-accent text-info",
  OUT_FOR_DELIVERY: "bg-sidebar-accent text-info",
  DELIVERED: "bg-success-soft text-success",
  CANCELLED: "bg-muted text-soft-foreground",
};

export function OrderStatusBadge({ status, className }: { status: OrderStatus; className?: string }) {
  const t = useTranslations("Orders.status");
  return (
    <span
      className={cn(
        "inline-flex h-6 shrink-0 items-center rounded-full px-2.5 text-xs/none font-semibold whitespace-nowrap",
        tone[status],
        className,
      )}
    >
      {t(status)}
    </span>
  );
}
