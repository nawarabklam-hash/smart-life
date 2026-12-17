"use client";

import { BadgeCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import type { AccountSummary } from "./account-summary";

/**
 * Who is signed in, at the top of the account menu and sheet. An approved trader gets the "Trader"
 * badge (wholesale prices); any other trader status says why prices are retail (owner's spec).
 */
export function AccountDetails({ user }: { user: AccountSummary }) {
  const t = useTranslations("Shell.account");
  const status = user.trader_status;
  return (
    <div className="flex flex-col gap-1 px-3 py-2">
      <p className="flex items-center gap-2 font-bold text-fg">
        <span className="truncate">{user.name}</span>
        {status === "approved" ? (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-brand-soft px-2 py-0.5 text-xs font-bold text-primary-on-soft">
            <BadgeCheck className="size-3.5" aria-hidden />
            {t("trader")}
          </span>
        ) : null}
      </p>
      <p className="truncate text-sm text-fg-muted">
        <bdi dir="ltr">{user.email}</bdi>
      </p>
      {status && status !== "approved" ? (
        <p className="mt-1 rounded-lg bg-surface-muted px-2.5 py-2 text-xs/5 text-fg">{t(`status.${status}`)}</p>
      ) : null}
    </div>
  );
}
