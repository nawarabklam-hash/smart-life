import type { Section } from "../nav";

/**
 * The panel's detail pages and what their "not found" says (owner's design, 2026-12-16): the
 * section colour, the list to go back to, and whether the URL's segment is worth showing as the
 * item's id (a static page's key is not).
 */
export type EntityKey =
  | "order"
  | "customer"
  | "trader"
  | "product"
  | "category"
  | "brand"
  | "optionType"
  | "coupon"
  | "banner"
  | "page"
  | "governorate";

export const entities: Record<EntityKey, { section: Section; list: string; showId: boolean }> = {
  order: { section: "sales", list: "/admin/orders", showId: true },
  customer: { section: "sales", list: "/admin/customers", showId: true },
  trader: { section: "sales", list: "/admin/traders", showId: true },
  product: { section: "catalog", list: "/admin/products", showId: true },
  category: { section: "catalog", list: "/admin/categories", showId: true },
  brand: { section: "catalog", list: "/admin/brands", showId: true },
  optionType: { section: "catalog", list: "/admin/option-types", showId: true },
  coupon: { section: "marketing", list: "/admin/coupons", showId: true },
  banner: { section: "marketing", list: "/admin/content/banners", showId: true },
  page: { section: "marketing", list: "/admin/content/pages", showId: false },
  governorate: { section: "system", list: "/admin/locations", showId: true },
};

/** The item's id as typed in the URL: the segment after the list ("/admin/orders/42/print" → "42"). */
export function entityIdFrom(pathname: string, list: string): string | undefined {
  if (!pathname.startsWith(`${list}/`)) return undefined;
  const segment = decodeURIComponent(pathname.slice(list.length + 1).split("/")[0] ?? "");
  return segment === "" ? undefined : segment.slice(0, 40);
}
