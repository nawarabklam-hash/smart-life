import { z } from "zod";

/*
 * What the API sends to render an email (contract `x-email-render`, T27). The contract keeps this
 * shape outside its paths, so it is not in the generated schema.d.ts: it is checked here at runtime,
 * with only the fields the templates use. Unknown fields are ignored.
 */

export const emailEvents = [
  "order.placed",
  "order.receipt_rejected",
  "order.confirmed",
  "order.preparing",
  "order.out_for_delivery",
  "order.delivered",
  "order.cancelled_by_admin",
  "order.cancelled_by_customer",
  "trader.application_received",
  "trader.approved",
  "trader.rejected",
  "trader.suspended",
  "trader.reactivated",
  "staff.invite",
  "password.reset",
] as const;
export type EmailEvent = (typeof emailEvents)[number];

const text = z.string().nullish();

const orderSchema = z.object({
  number: z.string(),
  type: z.string().nullish(),
  payment_method: z.string().nullish(),
  submitted_at: text,
  delivery: z
    .object({ governorate_name: text, district_name: text, address_line: text })
    .nullish(),
  // REQ16 (owner's decision 2026-12-19): the customer sees Syrian pounds only. Each amount comes ready
  // ("217,000 ل.س" / "217,000 SYP"), null for an old order placed before the first exchange rate.
  // The dollar fields are still sent until the templates move, then removed: never read them.
  items: z
    .array(z.object({ name: z.string(), variant: text, qty: z.number(), line_total_syp_display: text }))
    .default([]),
  subtotal_syp_display: text,
  discount_total_syp: text,
  discount_total_syp_display: text,
  // null: the delivery fee is agreed by phone (not free); "0": free delivery.
  delivery_fee_syp: text,
  delivery_fee_syp_display: text,
  total_syp_display: text,
  coupon_code: text,
});
export type EmailOrder = z.infer<typeof orderSchema>;

export const emailDataSchema = z.object({
  recipient: z.object({ name: text, email: text }).nullish(),
  store: z.object({ name: text, phone: text, whatsapp: text }).nullish(),
  order: orderSchema.nullish(),
  trader: z.object({ name: text, shop_name: text }).nullish(),
  reason: text,
  refund_notice: z.boolean().nullish(),
  expires_in_hours: z.number().nullish(),
  expires_in_minutes: z.number().nullish(),
  links: z
    .object({ order: text, warranty: text, trader_account: text, set_password: text, reset: text })
    .partial()
    .nullish(),
});
export type EmailData = z.infer<typeof emailDataSchema>;

export const emailRequestSchema = z.object({
  event: z.enum(emailEvents),
  locale: z.enum(["ar", "en"]),
  data: emailDataSchema,
});
export type EmailRequest = z.infer<typeof emailRequestSchema>;
