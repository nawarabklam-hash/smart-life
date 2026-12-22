"use client";

import { Package } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { links } from "@/lib/links";
import { useHasOrders } from "../hooks";

/**
 * "My orders" in the header, next to the cart (owner, 2026-12-22): a tool button with a box, its
 * name on hover. Shown from the customer's first order on, so a new visitor never sees it. It stays
 * in the account menu too.
 */
export function HeaderOrdersButton({ className }: { className: string }) {
  const t = useTranslations("Shell.account");
  const { data: hasOrders } = useHasOrders();
  if (!hasOrders) return null;
  return (
    <Link href={links.accountOrders()} aria-label={t("orders")} title={t("orders")} className={className}>
      <Package className="size-5" aria-hidden />
    </Link>
  );
}
