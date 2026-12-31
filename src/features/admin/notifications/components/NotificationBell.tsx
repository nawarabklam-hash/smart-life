"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  CheckCheck,
  CircleX,
  Coins,
  MailWarning,
  PackageSearch,
  ReceiptText,
  ShoppingBag,
  UserRoundPlus,
  X,
  type LucideIcon,
} from "lucide-react";
import { useNow, useTranslations } from "next-intl";
import { Button } from "@/components/admin/ui/button";
import { Popover, PopoverClose, PopoverContent, PopoverTitle, PopoverTrigger } from "@/components/admin/ui/popover";
import { Skeleton } from "@/components/admin/ui/skeleton";
import { isApiError } from "@/lib/api/errors";
import { formatCount, formatPrice, formatRate, formatRelativeTime } from "@/lib/format";
import { openFresh } from "@/lib/open-fresh";
import { cn } from "@/lib/utils";
import { headerIconButton } from "./header-button";
import { useMarkAllNotificationsRead, useMarkNotificationRead, useNotifications } from "../hooks";
import type { AdminNotification, NotificationType } from "../schemas";

const icons: Record<NotificationType, LucideIcon> = {
  "order.created": ShoppingBag,
  "order.receipt_uploaded": ReceiptText,
  "order.cancelled_by_customer": CircleX,
  "trader.applied": UserRoundPlus,
  "trader.reapplied": UserRoundPlus,
  "exchange_rate.stale": Coins,
  "exchange_rate.rejected": Coins,
  "email.failed": MailWarning,
  "product_request.created": PackageSearch,
};

/** next-intl keys cannot contain dots: "order.created" -> "order_created". */
type TypeKey = NotificationType extends `${infer A}.${infer B}` ? `${A}_${B}` : never;
const typeKey = (type: NotificationType) => type.replace(".", "_") as TypeKey;

/**
 * The bell at the top of the panel (SRS §6.3): unread count, the list, "mark all as read".
 * Clicking a notification marks it read and opens its order or its trader (subject_id is the
 * user's id, as in /admin/traders/{id}), the products customers asked for, or the exchange rate in the settings. Failed-email
 * notifications only get marked read until the audit log screen exists (AUDIT1).
 */
export function NotificationBell() {
  const t = useTranslations("Notifications");
  const router = useRouter();
  const { data, isPending, isError, error, refetch } = useNotifications();
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();
  const [open, setOpen] = useState(false);

  function openNotification(item: AdminNotification) {
    if (item.read_at === null || item.read_at === undefined) markRead.mutate(item.id);
    const href =
      item.subject_type === "order"
        ? `/admin/orders/${item.subject_id}`
        : item.subject_type === "trader"
          ? `/admin/traders/${item.subject_id}`
          : item.subject_type === "exchange_rate"
            ? "/admin/settings?tab=exchange"
            : item.subject_type === "product_request"
              ? "/admin/product-requests"
              : undefined;
    if (href) {
      setOpen(false);
      router.push(href);
    }
  }

  // The session ended (token revoked or expired): back to the login page, with nothing kept in memory.
  const signedOut = isApiError(error) && error.status === 401;
  useEffect(() => {
    if (signedOut) void openFresh("/admin/login");
  }, [signedOut]);

  const unread = data?.unread ?? 0;
  const newestId = data?.items[0]?.id ?? 0;
  const badge = unread > 99 ? "99+" : formatCount(unread);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            className={cn(headerIconButton, "relative")}
            aria-label={unread > 0 ? t("bellUnread", { count: unread }) : t("bell")}
          />
        }
      >
        {/* Rings when a new notification arrives: the newest id changes, so the icon remounts. */}
        <Bell
          key={newestId}
          aria-hidden
          className={cn(
            "size-5.5 origin-top transition-colors",
            unread > 0 && "animate-bell-ring text-primary motion-reduce:animate-none",
          )}
        />
        {unread > 0 && (
          <span
            key={unread}
            aria-hidden
            className="absolute -end-2 -top-1.5 flex animate-in duration-300 zoom-in-50 fade-in motion-reduce:animate-none h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-[0.6875rem]/none font-bold text-white ring-2 ring-background"
          >
            {badge}
          </span>
        )}
      </PopoverTrigger>

      {/* --available-width (Base UI): never wider than the space on screen, scrollbar included. */}
      <PopoverContent align="end" className="w-96 max-w-[calc(var(--available-width)-0.5rem)] gap-0 p-0">
        <div className="flex items-center justify-between gap-2 border-b px-4 py-3">
          <PopoverTitle className="text-lg/7 font-bold">{t("title")}</PopoverTitle>
          <div className="flex items-center gap-1">
            {/* Only when something is unread: a faded, disabled button read as broken. */}
            {unread > 0 && (
              <Button
                variant="ghost"
                size="sm"
                className="h-8 rounded-full bg-brand-soft px-3.5 text-sm font-semibold text-primary hover:bg-primary hover:text-primary-foreground"
                onClick={() => markAllRead.mutate()}
              >
                <CheckCheck className="size-4" aria-hidden />
                {t("markAllRead")}
              </Button>
            )}
            <PopoverClose
              render={<Button variant="ghost" size="icon" className="size-9 rounded-lg" aria-label={t("close")} />}
            >
              <X className="size-5" aria-hidden />
            </PopoverClose>
          </div>
        </div>

        <div className="max-h-[min(28rem,70dvh)] overflow-y-auto [scrollbar-width:thin]">
          {isPending ? (
            <ListSkeleton />
          ) : isError && !data ? (
            <div className="flex flex-col items-center gap-2 px-4 py-8 text-center text-sm text-muted-foreground">
              <p>{t("error")}</p>
              <Button variant="outline" size="sm" onClick={() => void refetch()}>
                {t("retry")}
              </Button>
            </div>
          ) : data.items.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-muted-foreground">{t("empty")}</p>
          ) : (
            <ul className="divide-y">
              {data.items.map((item) => (
                <li
                  key={item.id}
                  className="animate-in duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] fade-in slide-in-from-top-2 motion-reduce:animate-none"
                >
                  <NotificationRow item={item} onOpen={() => openNotification(item)} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

function NotificationRow({ item, onOpen }: { item: AdminNotification; onOpen: () => void }) {
  const t = useTranslations("Notifications");
  const now = useNow({ updateInterval: 60_000 });
  const Icon = icons[item.type];
  const unread = item.read_at === null || item.read_at === undefined;
  const info = item.data ?? {};
  const isOrder = item.subject_type === "order";
  const subject = isOrder ? info.number : item.subject_type === "trader" ? info.shop_name : undefined;
  const total = isOrder ? info.total : undefined;
  const detail = notificationDetail(item, t);

  return (
    <button
      type="button"
      onClick={onOpen}
      className={cn(
        "flex w-full items-start gap-3 px-4 py-3.5 text-start transition-colors duration-300 outline-none hover:bg-muted/70 focus-visible:bg-muted/70",
        unread && "bg-brand-soft/70",
      )}
    >
      <span
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-xl transition-colors duration-300",
          unread ? "bg-primary text-primary-foreground shadow-sm" : "bg-brand-soft text-primary",
        )}
      >
        <Icon className="size-5" aria-hidden />
      </span>

      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-2">
          <span className={cn("text-[0.9375rem]/6", unread ? "font-bold text-foreground" : "font-semibold text-foreground")}>
            {t(`type.${typeKey(item.type)}`)}
          </span>
          <span className="flex shrink-0 items-center gap-1.5 text-[0.8125rem]/5 text-soft-foreground">
            {formatRelativeTime(item.created_at, now, "ar")}
            {unread && (
              <span className="size-2 rounded-full bg-primary">
                <span className="sr-only">{t("unread")}</span>
              </span>
            )}
          </span>
        </span>

        {info.customer_name && <span className="block truncate text-sm/6 font-medium text-foreground">{info.customer_name}</span>}
        {detail && <span className="block text-sm/6 text-pretty text-foreground">{detail}</span>}
        {item.type === "email.failed" && info.error && (
          <span dir="ltr" className="mt-0.5 block truncate text-start text-xs text-soft-foreground">
            {info.error}
          </span>
        )}
        {item.type === "order.cancelled_by_customer" && info.refund_due && (
          <span className="mt-1 inline-block rounded-md bg-danger-soft px-2 py-0.5 text-xs font-semibold text-danger">
            {t("refundDue")}
          </span>
        )}

        {(subject || total) && (
          <span className="mt-0.5 flex items-center justify-between gap-2 text-sm/5">
            {subject && (
              <bdi dir="ltr" className="truncate font-mono text-[0.8125rem] font-medium text-soft-foreground">
                {subject}
              </bdi>
            )}
            {total && (
              <span dir="ltr" className="shrink-0 font-latin text-[0.9375rem] font-semibold text-primary tabular-nums">
                {formatPrice(total)}
              </span>
            )}
          </span>
        )}
      </span>
    </button>
  );
}

/** The one line a non-order notification needs: the rates, or which email failed and to whom. */
function notificationDetail(item: AdminNotification, t: ReturnType<typeof useTranslations<"Notifications">>) {
  const info = item.data ?? {};
  switch (item.type) {
    case "exchange_rate.stale":
      return info.rate ? t("detail.stale", { rate: formatRate(info.rate) }) : t("detail.staleNoRate");
    case "exchange_rate.rejected":
      return info.rate && info.previous_rate
        ? t("detail.rejected", { rate: formatRate(info.rate), previous: formatRate(info.previous_rate) })
        : undefined;
    case "email.failed":
      return info.to_email ? t("detail.emailFailed", { event: info.type ?? "", email: info.to_email }) : undefined;
    default:
      return undefined;
  }
}

function ListSkeleton() {
  return (
    <div className="space-y-3 p-3">
      {[0, 1, 2].map((key) => (
        <div key={key} className="flex gap-3">
          <Skeleton className="size-9 rounded-lg" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-3 w-1/2" />
          </div>
        </div>
      ))}
    </div>
  );
}
