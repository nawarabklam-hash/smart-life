import { z } from "zod";

/**
 * The checkout form (contract PlaceOrderRequest). Error texts are keys under "Checkout.errors",
 * translated by the form. The map point and the receipt live outside the form (a map and a file):
 * the page checks them itself. The server checks everything again; its messages are shown as they come.
 */

/** "Another district" in the district list: the name is typed instead (`district_other`). */
export const OTHER_DISTRICT = "other";
/** The address choice for a new address (a saved one is its id). */
export const NEW_ADDRESS = "new";

export const checkoutSchema = z
  .object({
    customer_name: z.string().trim().min(2, "nameMin").max(120, "tooLong"),
    customer_phone: z
      .string()
      .trim()
      .min(1, "phoneRequired")
      .max(20, "tooLong")
      .regex(/^\+?[\d\s-]*$/, "phoneInvalid"),
    address: z.string().min(1, "addressRequired"),
    governorate_id: z.string(),
    district: z.string(),
    district_other: z.string().trim().max(120, "tooLong"),
    address_line: z.string().trim().max(255, "tooLong"),
    save_address: z.boolean(),
    address_label: z.string().trim().max(60, "tooLong"),
    payment_method: z.enum(["", "cod", "shamcash"]),
    preferred_place: z.string().trim().max(255, "tooLong"),
    notes: z.string().trim().max(2000, "tooLong"),
  })
  .superRefine((value, context) => {
    const issue = (path: keyof typeof value, message: string) => context.addIssue({ code: "custom", path: [path], message });
    if (!value.payment_method) issue("payment_method", "paymentRequired");
    if (value.address !== NEW_ADDRESS) return;
    if (!value.governorate_id) issue("governorate_id", "governorateRequired");
    else if (!value.district) issue("district", "districtRequired");
    if (value.district === OTHER_DISTRICT && value.district_other.length < 2) issue("district_other", "districtOtherRequired");
    if (value.address_line.length < 5) issue("address_line", "addressLineMin");
    // Run even when a field above failed, so every missing part shows at once.
  }, { when: () => true });

export type CheckoutValues = z.input<typeof checkoutSchema>;

/** The contract's rough box around Syria for the map point (PlaceOrderRequest lat / lng). */
export const SYRIA_BOUNDS = { latMin: 32, latMax: 37.5, lngMin: 35.5, lngMax: 42.5 } as const;

export type MapPoint = { lat: number; lng: number };

export function insideSyria(point: MapPoint): boolean {
  return point.lat >= SYRIA_BOUNDS.latMin && point.lat <= SYRIA_BOUNDS.latMax && point.lng >= SYRIA_BOUNDS.lngMin && point.lng <= SYRIA_BOUNDS.lngMax;
}

/** The receipt photo: JPG, PNG or WebP, up to 5 MB (contract PlaceOrderRequest.receipt). */
export const RECEIPT_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const RECEIPT_MAX_BYTES = 5 * 1024 * 1024;

/** The multipart body of POST /orders. Booleans go as "1", which Laravel's boolean rule accepts. */
export function orderFormData({
  values,
  idempotencyKey,
  quoteHash,
  coupon,
  point,
  receipt,
}: {
  values: CheckoutValues;
  idempotencyKey: string;
  quoteHash: string;
  coupon: string | null;
  point: MapPoint | null;
  receipt: File | null;
}): FormData {
  const data = new FormData();
  data.set("idempotency_key", idempotencyKey);
  data.set("quote_hash", quoteHash);
  data.set("payment_method", values.payment_method);
  data.set("customer_name", values.customer_name.trim());
  data.set("customer_phone", values.customer_phone.trim());
  if (coupon) data.set("coupon_code", coupon);

  if (values.address === NEW_ADDRESS) {
    data.set("governorate_id", values.governorate_id);
    if (values.district === OTHER_DISTRICT) data.set("district_other", values.district_other.trim());
    else data.set("district_id", values.district);
    data.set("address_line", values.address_line.trim());
    if (point) {
      data.set("lat", String(point.lat));
      data.set("lng", String(point.lng));
    }
    if (values.save_address) {
      data.set("save_address", "1");
      if (values.address_label.trim()) data.set("address_label", values.address_label.trim());
    }
  } else {
    data.set("address_id", values.address);
  }

  if (values.preferred_place.trim()) data.set("preferred_place", values.preferred_place.trim());
  if (values.notes.trim()) data.set("notes", values.notes.trim());
  if (values.payment_method === "shamcash" && receipt) data.set("receipt", receipt);
  return data;
}
