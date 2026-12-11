"use client";

import { useTranslations } from "next-intl";
import { TraderStatusBadge } from "@/components/admin/TraderStatusBadge";
import { cn } from "@/lib/utils";
import type { AccountStatus, AdminCustomerListItem } from "../schemas";

const badge = "inline-flex h-6 shrink-0 items-center rounded-full px-2.5 text-xs/none font-semibold whitespace-nowrap";

/** Customer, or the trader's status (pending, approved...), which says more than "trader". */
export function TypeBadge({ customer }: { customer: Pick<AdminCustomerListItem, "type" | "trader_status"> }) {
  const t = useTranslations("Customers.type");
  if (customer.type === "trader" && customer.trader_status) return <TraderStatusBadge status={customer.trader_status} />;
  return <span className={cn(badge, "bg-muted text-soft-foreground")}>{t(customer.type)}</span>;
}

/** Active, or blocked (SRS §4.4). */
export function AccountStatusBadge({ status, className }: { status: AccountStatus; className?: string }) {
  const t = useTranslations("Customers.status");
  return (
    <span className={cn(badge, status === "blocked" ? "bg-danger-soft text-danger" : "bg-success-soft text-success", className)}>
      {t(status)}
    </span>
  );
}
