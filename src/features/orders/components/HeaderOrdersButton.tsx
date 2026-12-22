"use client";

import { Package } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { links } from "@/lib/links";
import { cn } from "@/lib/utils";
import { useHasOrders } from "../hooks";

/**
 * "My orders" in the header (owner, 2026-12-22): the word itself, styled like the language switch
 * next to it (desktop: next to the cart; phone: next to "EN"). Shown from the customer's first order
 * on, so a new visitor never sees it (and only with a session: the header checks the cookie). It
 * stays in the account menu too.
 */
export function HeaderOrdersButton({ className, iconClassName }: { className?: string; iconClassName?: string }) {
  const t = useTranslations("Shell.account");
  const { data: hasOrders } = useHasOrders();
  if (!hasOrders) return null;
  return (
    <Link
      href={links.accountOrders()}
      className={cn(
        "inline-flex min-h-11 min-w-11 items-center justify-center rounded-full px-3 text-sm font-semibold whitespace-nowrap text-fg hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-primary",
        className,
      )}
    >
      {/* Owner, 2026-12-22: a box before the word, in the text's colour (20px desktop, 18px phone). */}
      {iconClassName ? <Package className={cn("shrink-0", iconClassName)} aria-hidden /> : null}
      {t("orders")}
    </Link>
  );
}
