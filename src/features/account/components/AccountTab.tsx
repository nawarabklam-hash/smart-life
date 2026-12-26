"use client";

import { User } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCurrentHref } from "@/hooks/use-current-href";
import { Link, usePathname } from "@/i18n/navigation";
import { links } from "@/lib/links";
import { cn } from "@/lib/utils";
import type { AccountSummary } from "./account-summary";

/**
 * "My account" in the phone bottom bar (owner's store-shell spec). A guest goes to sign in and comes
 * back to this page; a signed-in account opens /account, the list of its sections.
 */
export function AccountTab({ user, itemClassName }: { user: AccountSummary | null; itemClassName: string }) {
  const t = useTranslations("Shell.account");
  const pathname = usePathname();
  const here = useCurrentHref();
  const active = pathname.startsWith("/auth/") || pathname === links.account() || pathname.startsWith(`${links.account()}/`);
  const href = user ? links.account() : active ? pathname : links.login(here);

  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      onNavigate={!user && active ? (event) => event.preventDefault() : undefined}
      className={cn(itemClassName, active ? "font-bold text-primary" : "text-fg-muted")}
    >
      <User className="size-6" aria-hidden />
      {t("title")}
    </Link>
  );
}

/** While the session is checked (inside <Suspense>): the guest tab, without reading the URL yet. */
export function AccountTabFallback({ itemClassName }: { itemClassName: string }) {
  const t = useTranslations("Shell.account");
  return (
    <Link href={links.login()} className={cn(itemClassName, "text-fg-muted")}>
      <User className="size-6" aria-hidden />
      {t("title")}
    </Link>
  );
}
