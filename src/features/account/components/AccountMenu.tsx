"use client";

import { LogIn, LogOut, Store, User, UserPlus, UserRound } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useTransition } from "react";
import { useSearchParams } from "next/navigation";
import { Menu, MenuItem, MenuLinkItem, MenuSeparator } from "@/components/ui/Menu";
import { usePathname } from "@/i18n/navigation";
import { links } from "@/lib/links";
import { cn } from "@/lib/utils";
import { logout } from "../actions";
import type { AccountSummary } from "./account-summary";
import { AccountDetails } from "./AccountDetails";

const trigger =
  "flex min-h-10 max-w-48 items-center gap-2 rounded-full px-3 text-sm font-semibold text-fg hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-primary data-popup-open:bg-surface-muted";

/**
 * Desktop header account button (owner, 2026-12-17: for everyone). A guest gets "Sign in" and
 * "Create account", both coming back to this page. A signed-in account sees who it is, its trader
 * status, the account's sections directly (owner: no "My account" step that repeats them) and
 * "Sign out". The /account list is the phone's way in, where there is no menu.
 */
export function AccountMenu({ user }: { user: AccountSummary | null }) {
  const t = useTranslations("Shell.account");
  const pathname = usePathname();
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
            <User className="size-5" aria-hidden />
            {t("login")}
          </>
        }
      >
        <MenuLinkItem href={links.login(pathname)}>
          <LogIn className="size-5 text-fg-muted" aria-hidden />
          {t("login")}
        </MenuLinkItem>
        <MenuLinkItem href={links.register(pathname)}>
          <UserPlus className="size-5 text-fg-muted" aria-hidden />
          {t("register")}
        </MenuLinkItem>
      </Menu>
    );
  }

  return (
    <Menu
      triggerClassName={trigger}
      triggerLabel={`${t("menuLabel")}: ${user.name}`}
      trigger={
        <>
          <User className="size-5 shrink-0" aria-hidden />
          <span className="truncate">{user.name.split(" ")[0]}</span>
        </>
      }
    >
      <AccountDetails user={user} />
      <MenuSeparator />
      <MenuLinkItem href={links.accountProfile(back)}>
        <UserRound className="size-5 text-fg-muted" aria-hidden />
        {t("profile")}
      </MenuLinkItem>
      <MenuLinkItem href={links.accountTrader(back)}>
        <Store className="size-5 text-fg-muted" aria-hidden />
        {user.trader_status ? t("traderAccount") : t("becomeTrader")}
      </MenuLinkItem>
      <MenuSeparator />
      <MenuItem disabled={pending} onClick={() => startTransition(() => logout(locale))} className={cn(pending && "opacity-60")}>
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
    <span className={cn(trigger, "text-fg-muted hover:bg-transparent")} aria-hidden>
      <User className="size-5" />
      {t("login")}
    </span>
  );
}
