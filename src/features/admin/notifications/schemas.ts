import { z } from "zod";
import type { components } from "@/lib/api/schema";

export type AdminNotification = components["schemas"]["AdminNotification"];
export type NotificationType = AdminNotification["type"];

/**
 * The contract types `data` as a free object ("ready text and short info"), so its keys are read
 * defensively: a missing or unexpected key is simply not shown. Keys sent today (backend
 * CreateAdminNotification): orders `number`, `customer_name`, `total`; traders `shop_name`,
 * `customer_name`. Asked to be added to the contract in BACKEND_REQUESTS.md.
 */
const text = z.string().min(1).optional().catch(undefined);

const notificationData = z.object({
  number: text,
  customer_name: text,
  total: text,
  shop_name: text,
});

export type NotificationData = z.infer<typeof notificationData>;

export function readNotificationData(data: AdminNotification["data"]): NotificationData {
  const parsed = notificationData.safeParse(data ?? {});
  return parsed.success ? parsed.data : {};
}
