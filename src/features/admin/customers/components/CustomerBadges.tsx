"use client";

import { useTranslations } from "next-intl";
import { TraderStatusBadge } from "@/components/admin/TraderStatusBadge";
import { cn } from "@/lib/utils";
import type { AccountStatus, AdminCustomerListItem } from "../schemas";

const badge = "inline-flex shrink-0 items-center rounded-full px-2.5 py-[3px] text-xs/[1.4] font-semibold whitespace-nowrap";

/** Customer, or the trader's status (pending, approved...), which says more than "trader". */
export function TypeBadge({ customer }: { customer: Pick<AdminCustomerListItem, "type" | "trader_status"> }) {
  const t = useTranslations("Customers.type");
  if (customer.type === "trader" && customer.trader_status) return <TraderStatusBadge status={customer.trader_status} />;
  return <span className={cn(badge, "bg-tab-count text-chip-ink")}>{t(customer.type)}</span>;
}

/** Blocked (SRS §4.4) in red; an active account shows nothing in lists (`quietActive`, owner's choice). */
export function AccountStatusBadge({ status, className, quietActive = false }: { status: AccountStatus; className?: string; quietActive?: boolean }) {
  const t = useTranslations("Customers.status");
  if (quietActive && status === "active") return null;
  return (
    <span className={cn(badge, status === "blocked" ? "bg-danger-soft text-danger" : "bg-success-soft text-success", className)}>
      {t(status)}
    </span>
  );
}
