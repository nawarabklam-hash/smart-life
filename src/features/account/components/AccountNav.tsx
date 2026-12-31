"use client";

import { ChevronLeft, LogOut, Package, Store, UserRound } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useTransition } from "react";
import { card } from "@/components/ui/card-styles";
import { Link } from "@/i18n/navigation";
import { links } from "@/lib/links";
import { openFresh } from "@/lib/open-fresh";
import { logout } from "../actions";
import type { AccountSummary } from "./account-summary";

const row =
  "flex min-h-14 w-full items-center gap-3 rounded-xl px-3 text-start text-base font-semibold text-fg hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-60";

/**
 * The account's sections as a list, on /account: the phone's way in (its bottom-bar tab), where
 * there is no header menu. "Become a trader" for an account that never applied, "Trader account"
 * otherwise. A section's "Back" returns here. Addresses join with their page.
 */
export function AccountNav({ user }: { user: AccountSummary }) {
  const t = useTranslations("Account.nav");
  const shell = useTranslations("Shell.account");
  const locale = useLocale();
  const [pending, startTransition] = useTransition();

  const items = [
    { href: links.accountOrders(), label: t("orders"), Icon: Package },
    { href: links.accountProfile(links.account()), label: t("profile"), Icon: UserRound },
    { href: links.accountTrader(links.account()), label: user.trader_status ? t("trader") : t("becomeTrader"), Icon: Store },
  ];

  return (
    <nav aria-label={t("label")} className={`${card} p-2`}>
      <ul className="flex flex-col gap-1">
        {items.map(({ href, label, Icon }) => (
          <li key={href}>
            <Link href={href} className={row}>
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-soft text-primary-on-soft">
                <Icon className="size-5" aria-hidden />
              </span>
              <span className="flex-1">{label}</span>
              <ChevronLeft className="size-5 text-fg-muted ltr:-scale-x-100" aria-hidden />
            </Link>
          </li>
        ))}
        <li className="mt-1 border-t border-border pt-1">
          <button type="button" disabled={pending} onClick={() => startTransition(async () => openFresh(await logout(locale)))} className={row}>
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-surface-muted text-fg-muted">
              <LogOut className="size-5 rtl:-scale-x-100" aria-hidden />
            </span>
            {shell("logout")}
          </button>
        </li>
      </ul>
    </nav>
  );
}
