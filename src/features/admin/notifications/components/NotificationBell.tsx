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
  const newestId = data?.items[0]?.id ?? 0;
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
        {/* Rings when a new notification arrives: the newest id changes, so the icon remounts. */}
        <Bell
          key={newestId}
          aria-hidden
          className={cn(
            "origin-top transition-colors",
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

      <PopoverContent align="end" className="w-[min(24rem,calc(100vw-1.5rem))] gap-0 p-0">
        <div className="flex items-center justify-between gap-2 border-b px-4 py-3">
          <PopoverTitle className="text-lg/7 font-bold">{t("title")}</PopoverTitle>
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
                <li
                  key={item.id}
                  className="animate-in duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] fade-in slide-in-from-top-2 motion-reduce:animate-none"
                >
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
  const total = item.subject_type === "order" ? info.total : undefined;

  return (
    <button
      type="button"
      onClick={onOpen}
      className={cn(
        "flex w-full items-start gap-3 px-4 py-3.5 text-start transition-colors duration-300 outline-none hover:bg-muted/70 focus-visible:bg-muted/70",
        unread && "bg-sidebar-accent/70",
      )}
    >
      <span
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-xl transition-colors duration-300",
          unread ? "bg-primary text-primary-foreground shadow-sm" : "bg-sidebar-accent text-primary",
        )}
      >
        <Icon className="size-5" aria-hidden />
      </span>

      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-2">
          <span className={cn("text-[0.9375rem]/6", unread ? "font-bold text-foreground" : "font-semibold text-foreground/85")}>
            {t(`type.${typeKey(item.type)}`)}
          </span>
          <span className="flex shrink-0 items-center gap-1.5 text-xs/5 text-muted-foreground">
            {formatRelativeTime(item.created_at, now, "ar")}
            {unread && (
              <span className="size-2 rounded-full bg-primary">
                <span className="sr-only">{t("unread")}</span>
              </span>
            )}
          </span>
        </span>

        {info.customer_name && <span className="block truncate text-sm/6 text-foreground/80">{info.customer_name}</span>}

        {(subject || total) && (
          <span className="mt-0.5 flex items-center justify-between gap-2 text-[0.8125rem]/5">
            {subject && (
              <bdi dir="ltr" className="truncate text-muted-foreground tabular-nums">
                {subject}
              </bdi>
            )}
            {total && (
              <span dir="ltr" className="shrink-0 font-semibold text-foreground tabular-nums">
                {formatPrice(total)}
              </span>
            )}
          </span>
        )}
      </span>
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
