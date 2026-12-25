"use client";

import { ChevronDown, LogIn, LogOut, Package, Store, User, UserPlus, UserRound } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useTransition } from "react";
import { useSearchParams } from "next/navigation";
import { Menu, MenuItem, MenuLinkItem, MenuSeparator } from "@/components/ui/Menu";
import { useCurrentHref } from "@/hooks/use-current-href";
import { usePathname } from "@/i18n/navigation";
import { links } from "@/lib/links";
import { openFresh } from "@/lib/open-fresh";
import { cn } from "@/lib/utils";
import { logout } from "../actions";
import type { AccountSummary } from "./account-summary";
import { AccountDetails } from "./AccountDetails";

/**
 * Light mode (owner, 2026-12-17): a white capsule with a light blue border, faintly blue under the
 * mouse. Dark mode: no border, same content (avatar, name, trader badge, arrow; owner).
 */
const trigger =
  "flex h-10 max-w-64 items-center gap-2 rounded-full border border-field-border bg-surface ps-3 pe-3 text-sm font-semibold text-fg hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-primary data-popup-open:bg-surface-hover dark:border-transparent dark:bg-transparent dark:hover:bg-surface-muted dark:data-popup-open:bg-surface-muted";

/** The first letter of the name, for the round avatar (works for Arabic and Latin names). */
function initialOf(name: string): string {
  return (Array.from(name.trim())[0] ?? "").toLocaleUpperCase();
}

/**
 * Desktop header account button (owner, 2026-12-17: for everyone). A guest gets "Sign in" and
 * "Create account", both coming back to this page. A signed-in account sees who it is, its trader
 * status, the account's sections directly (owner: no "My account" step that repeats them) and
 * "Sign out". The /account list is the phone's way in, where there is no menu.
 */
export function AccountMenu({ user }: { user: AccountSummary | null }) {
  const t = useTranslations("Shell.account");
  const pathname = usePathname();
  const here = useCurrentHref();
  // From an account page, "Back" keeps pointing where the customer started, not at that page.
  const searchParams = useSearchParams();
  const back = pathname.startsWith("/account") ? (searchParams.get("back") ?? undefined) : pathname;
  const locale = useLocale();
  const [pending, startTransition] = useTransition();

  if (!user) {
    return (
      <Menu
        triggerClassName={trigger}
        trigger={
          <>
            <User className="size-5 text-primary dark:text-fg" aria-hidden />
            {t("login")}
          </>
        }
      >
        <MenuLinkItem href={links.login(here)}>
          <LogIn className="size-5 text-fg-muted" aria-hidden />
          {t("login")}
        </MenuLinkItem>
        <MenuLinkItem href={links.register(here)}>
          <UserPlus className="size-5 text-fg-muted" aria-hidden />
          {t("register")}
        </MenuLinkItem>
      </Menu>
    );
  }

  return (
    <Menu
      triggerClassName={cn(trigger, "ps-1")}
      triggerLabel={`${t("menuLabel")}: ${user.name}`}
      trigger={
        <>
          <span
            className="grid size-7.5 shrink-0 place-items-center rounded-full bg-primary text-sm font-bold text-on-primary"
            aria-hidden
          >
            {initialOf(user.name)}
          </span>
          <span className="truncate">{user.name.split(" ")[0]}</span>
          {user.trader_status === "approved" ? (
            <span className="shrink-0 rounded-lg bg-brand-soft px-1.5 py-0.5 text-[11px] font-bold text-primary-on-soft">
              {t("trader")}
            </span>
          ) : null}
          <ChevronDown className="size-4 shrink-0 text-fg-muted" aria-hidden />
        </>
      }
    >
      <AccountDetails user={user} />
      <MenuSeparator />
      <MenuLinkItem href={links.accountOrders()}>
        <Package className="size-5 text-fg-muted" aria-hidden />
        {t("orders")}
      </MenuLinkItem>
      <MenuLinkItem href={links.accountProfile(back)}>
        <UserRound className="size-5 text-fg-muted" aria-hidden />
        {t("profile")}
      </MenuLinkItem>
      <MenuLinkItem href={links.accountTrader(back)}>
        <Store className="size-5 text-fg-muted" aria-hidden />
        {user.trader_status ? t("traderAccount") : t("becomeTrader")}
      </MenuLinkItem>
      <MenuSeparator />
      <MenuItem disabled={pending} onClick={() => startTransition(async () => openFresh(await logout(locale)))} className={cn(pending && "opacity-60")}>
        <LogOut className="size-5 text-fg-muted rtl:-scale-x-100" aria-hidden />
        {t("logout")}
      </MenuItem>
    </Menu>
  );
}

/** While the session is checked (inside <Suspense>): the same size, so the header does not move. */
export function AccountMenuFallback() {
  const t = useTranslations("Shell.account");
  return (
    <span className={cn(trigger, "text-fg-muted hover:bg-surface")} aria-hidden>
      <User className="size-5 text-primary dark:text-fg" />
      {t("login")}
    </span>
  );
}
