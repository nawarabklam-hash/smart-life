"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  CheckCheck,
  CircleX,
  ReceiptText,
  ShoppingBag,
  UserRoundPlus,
  type LucideIcon,
} from "lucide-react";
import { useNow, useTranslations } from "next-intl";
import { Button } from "@/components/admin/ui/button";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@/components/admin/ui/popover";
import { Skeleton } from "@/components/admin/ui/skeleton";
import { isApiError } from "@/lib/api/errors";
import { formatCount, formatPrice, formatRelativeTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useMarkAllNotificationsRead, useMarkNotificationRead, useNotifications } from "../hooks";
import { readNotificationData, type AdminNotification, type NotificationType } from "../schemas";

const icons: Record<NotificationType, LucideIcon> = {
  "order.created": ShoppingBag,
  "order.receipt_uploaded": ReceiptText,
  "order.cancelled_by_customer": CircleX,
  "trader.applied": UserRoundPlus,
  "trader.reapplied": UserRoundPlus,
};

/** next-intl keys cannot contain dots: "order.created" -> "order_created". */
const typeKey = (type: NotificationType) =>
  type.replace(".", "_") as "order_created" | "order_receipt_uploaded" | "order_cancelled_by_customer" | "trader_applied" | "trader_reapplied";

/**
 * The bell at the top of the panel (SRS §6.3): unread count, the list, "mark all as read".
 * Clicking a notification marks it read. It will also open the order or trader once those
 * screens exist (orders §6.4, traders): until then it only marks it read.
 */
export function NotificationBell() {
  const t = useTranslations("Notifications");
  const router = useRouter();
  const { data, isPending, isError, error, refetch } = useNotifications();
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();

  // The session ended (token revoked or expired): back to the login page.
  const signedOut = isApiError(error) && error.status === 401;
  useEffect(() => {
    if (signedOut) router.replace("/admin/login");
  }, [signedOut, router]);

  const unread = data?.unread ?? 0;
  const badge = unread > 99 ? "99+" : formatCount(unread);

  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            className="relative"
            aria-label={unread > 0 ? t("bellUnread", { count: unread }) : t("bell")}
          />
        }
      >
        <Bell aria-hidden />
        {unread > 0 && (
          <span
            aria-hidden
            className="absolute -end-2 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-[0.6875rem]/none font-bold text-white ring-2 ring-background"
          >
            {badge}
          </span>
        )}
      </PopoverTrigger>

      <PopoverContent align="end" className="w-[min(24rem,calc(100vw-1.5rem))] gap-0 p-0">
        <div className="flex items-center justify-between gap-2 border-b px-3 py-2">
          <PopoverTitle className="text-base font-semibold">{t("title")}</PopoverTitle>
          <Button
            variant="ghost"
            size="sm"
            className="text-primary"
            disabled={unread === 0}
            onClick={() => markAllRead.mutate()}
          >
            <CheckCheck aria-hidden />
            {t("markAllRead")}
          </Button>
        </div>

        <div className="max-h-[min(28rem,70vh)] overflow-y-auto">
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
                <li key={item.id}>
                  <NotificationRow item={item} onOpen={() => markRead.mutate(item.id)} />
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
  const info = readNotificationData(item.data);
  const subject = item.subject_type === "order" ? info.number : info.shop_name;
  // Order number / shop name, customer, total: whatever the notification carries.
  const details = [
    subject && <bdi dir="ltr">{subject}</bdi>,
    info.customer_name && <span>{info.customer_name}</span>,
    item.subject_type === "order" && info.total && <span dir="ltr">{formatPrice(info.total)}</span>,
  ].filter(Boolean);

  return (
    <button
      type="button"
      onClick={onOpen}
      className={cn(
        "flex w-full items-start gap-3 px-3 py-3 text-start transition-colors outline-none hover:bg-muted focus-visible:bg-muted",
        unread && "bg-sidebar-accent/60",
      )}
    >
      <span
        className={cn(
          "mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg",
          unread ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
        )}
      >
        <Icon className="size-4" aria-hidden />
      </span>

      <span className="min-w-0 flex-1">
        <span className={cn("block text-sm/5", unread ? "font-semibold" : "font-medium")}>
          {t(`type.${typeKey(item.type)}`)}
        </span>
        {details.length > 0 && (
          <span className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs/5 text-muted-foreground">
            {details.map((detail, index) => (
              <span key={index} className="contents">
                {index > 0 && <span aria-hidden>·</span>}
                {detail}
              </span>
            ))}
          </span>
        )}
        <span className="mt-0.5 block text-xs/4 text-muted-foreground">
          {formatRelativeTime(item.created_at, now, "ar")}
        </span>
      </span>

      {unread && (
        <span className="mt-2 size-2 shrink-0 rounded-full bg-primary">
          <span className="sr-only">{t("unread")}</span>
        </span>
      )}
    </button>
  );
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
