import type { components } from "@/lib/api/schema";

type ContractNotification = components["schemas"]["AdminNotification"];
/** The product request's type and subject are TEMPORARY here: BACKEND_REQUESTS.md, item 5, until openapi.yaml has them. */
export type AdminNotification = Omit<ContractNotification, "type" | "subject_type"> & {
  type: ContractNotification["type"] | "product_request.created";
  subject_type: ContractNotification["subject_type"] | "product_request";
};
export type NotificationType = AdminNotification["type"];
/** Keys per type are in the contract (REQ6, AUDIT1, FX1), so `data` is read as typed. */
export type NotificationData = NonNullable<AdminNotification["data"]>;
