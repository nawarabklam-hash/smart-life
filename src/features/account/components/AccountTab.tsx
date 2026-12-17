"use client";

import { LogOut, User } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { buttonStyles } from "@/components/ui/button-styles";
import { Link, usePathname } from "@/i18n/navigation";
import { links } from "@/lib/links";
import { cn } from "@/lib/utils";
import { logout } from "../actions";
import type { AccountSummary } from "./account-summary";
import { AccountDetails } from "./AccountDetails";

/**
 * "My account" in the phone bottom bar (owner's store-shell spec). A guest goes to sign in and comes
 * back to this page; a signed-in account opens a sheet with who it is and "Sign out".
 */
export function AccountTab({ user, itemClassName }: { user: AccountSummary | null; itemClassName: string }) {
  const t = useTranslations("Shell.account");
  const shell = useTranslations("Shell");
  const pathname = usePathname();
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const active = pathname.startsWith("/auth/");

  if (!user) {
    return (
      <Link
        href={active ? pathname : links.login(pathname)}
        aria-current={active ? "page" : undefined}
        className={cn(itemClassName, active ? "font-bold text-primary" : "text-fg-muted")}
      >
        <User className="size-6" aria-hidden />
        {t("title")}
      </Link>
    );
  }

  return (
    <BottomSheet
      open={open}
      onOpenChange={setOpen}
      triggerClassName={cn(itemClassName, "w-full", open ? "font-bold text-primary" : "text-fg-muted")}
      trigger={
        <>
          <User className="size-6" aria-hidden />
          {t("title")}
        </>
      }
      title={t("title")}
      closeLabel={shell("close")}
    >
      <div className="flex flex-col gap-4">
        <AccountDetails user={user} />
        <button
          type="button"
          disabled={pending}
          onClick={() => startTransition(() => logout(locale))}
          className={buttonStyles({
            variant: "secondary",
            className: "w-full",
          })}
        >
          <LogOut className="size-5 rtl:-scale-x-100" aria-hidden />
          {t("logout")}
        </button>
      </div>
    </BottomSheet>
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
