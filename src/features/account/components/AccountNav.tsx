"use client";

import { ChevronLeft, LogOut, Store, UserRound } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useTransition } from "react";
import { Link, usePathname } from "@/i18n/navigation";
import { links } from "@/lib/links";
import { cn } from "@/lib/utils";
import { logout } from "../actions";
import type { AccountSummary } from "./account-summary";

/**
 * The account's sections (owner, 2026-12-17): a list on the phone's /account page, a side column
 * on desktop. "Become a trader" for an account that never applied, "Trader account" otherwise.
 * Addresses and orders join with their pages.
 */
export function AccountNav({ user, variant }: { user: AccountSummary; variant: "list" | "side" }) {
  const t = useTranslations("Account.nav");
  const shell = useTranslations("Shell.account");
  const pathname = usePathname();
  const locale = useLocale();
  const [pending, startTransition] = useTransition();

  const items = [
    { href: links.accountProfile(), label: t("profile"), Icon: UserRound },
    { href: links.accountTrader(), label: user.trader_status ? t("trader") : t("becomeTrader"), Icon: Store },
  ];
  const list = variant === "list";
  const row = cn(
    "flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-start font-semibold focus-visible:outline-2 focus-visible:outline-primary",
    list ? "text-base hover:bg-surface-muted" : "text-sm hover:bg-surface-muted",
  );

  return (
    <nav aria-label={t("label")} className={cn(list && "rounded-2xl border border-border bg-surface p-2")}>
      <ul className="flex flex-col gap-1">
        {items.map(({ href, label, Icon }) => {
          const active = pathname === href;
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(row, active ? "bg-brand-soft text-primary-on-soft" : "text-fg")}
              >
                <Icon className="size-5 shrink-0" aria-hidden />
                <span className="flex-1">{label}</span>
                {list ? <ChevronLeft className="size-5 text-fg-muted ltr:-scale-x-100" aria-hidden /> : null}
              </Link>
            </li>
          );
        })}
        <li className="mt-1 border-t border-border pt-1">
          <button
            type="button"
            disabled={pending}
            onClick={() => startTransition(() => logout(locale))}
            className={cn(row, "text-fg disabled:opacity-60")}
          >
            <LogOut className="size-5 shrink-0 rtl:-scale-x-100" aria-hidden />
            {shell("logout")}
          </button>
        </li>
      </ul>
    </nav>
  );
}

/** Desktop side column on the section pages; the /account page itself shows the list in full instead. */
export function AccountSidebar({ user }: { user: AccountSummary }) {
  const pathname = usePathname();
  if (pathname === links.account()) return null;
  return (
    <aside className="w-60 shrink-0 max-lg:hidden">
      <div className="sticky top-28">
        <AccountNav user={user} variant="side" />
      </div>
    </aside>
  );
}
