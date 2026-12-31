import type { components } from "@/lib/api/schema";

export type AdminNotification = components["schemas"]["AdminNotification"];
export type NotificationType = AdminNotification["type"];
/** Keys per type are in the contract (REQ6, AUDIT1, FX1), so `data` is read as typed. */
export type NotificationData = NonNullable<AdminNotification["data"]>;
