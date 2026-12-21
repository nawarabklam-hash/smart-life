"use client";

import { ShoppingCart } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { links } from "@/lib/links";
import { cn } from "@/lib/utils";
import { useCartCount } from "../hooks";

/** The number on the cart icon: nothing for an empty cart, "99+" past 99. */
function CountBubble({ count, className }: { count: number | null; className?: string }) {
  if (!count) return null;
  return (
    <span
      aria-hidden
      dir="ltr"
      className={cn(
        "absolute grid h-4.5 min-w-4.5 place-items-center rounded-full bg-primary px-1 text-[10px]/none font-bold text-on-primary tabular-nums ring-2 ring-surface",
        className,
      )}
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}

function useCartLabel() {
  const t = useTranslations("Cart");
  const count = useCartCount();
  return { count, label: count ? t("iconLabel", { count }) : t("title") };
}

/** Desktop header (owner's store-shell spec): the cart before the account, as a tool button. */
export function HeaderCartButton({ className }: { className: string }) {
  const { count, label } = useCartLabel();
  return (
    <Link href={links.cart()} aria-label={label} className={cn("relative", className)}>
      <ShoppingCart className="size-5" aria-hidden />
      <CountBubble count={count} className="-end-1 -top-1" />
    </Link>
  );
}

/** Phone bottom bar (owner's store-shell spec): Home, Categories, Cart, My account, More. */
export function CartTab({ active, itemClassName }: { active: boolean; itemClassName: string }) {
  const t = useTranslations("Cart");
  const { count, label } = useCartLabel();
  return (
    <Link
      href={links.cart()}
      aria-label={label}
      aria-current={active ? "page" : undefined}
      className={cn(itemClassName, active ? "font-bold text-primary" : "text-fg-muted")}
    >
      <span className="relative">
        <ShoppingCart className="size-6" aria-hidden />
        <CountBubble count={count} className="-end-2.5 -top-1.5" />
      </span>
      {t("title")}
    </Link>
  );
}
