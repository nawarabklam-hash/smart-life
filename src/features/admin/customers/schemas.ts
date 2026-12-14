import { z } from "zod";
import type { components, paths } from "@/lib/api/schema";

type Schemas = components["schemas"];
export type AdminCustomerListItem = Schemas["AdminCustomerListItem"];
export type AdminCustomerDetail = Schemas["AdminCustomerDetail"];
export type AdminOrderListItem = Schemas["AdminOrderListItem"];
export type AdminGovernorate = Schemas["AdminGovernorate"];
export type AdminDistrict = Schemas["AdminDistrict"];
export type ShopInput = Schemas["ShopInput"];
export type TraderStatus = Schemas["TraderStatus"];
export type CustomerType = AdminCustomerListItem["type"];
export type AccountStatus = AdminCustomerListItem["status"];

/** The contract's AdminPerPage maximum. */
export const CUSTOMERS_PER_PAGE = 25;

export const customerTypes = ["customer", "trader"] as const satisfies readonly CustomerType[];
export const accountStatuses = ["active", "blocked"] as const satisfies readonly AccountStatus[];

/** The list's sort values (REQ9): "-" is descending; the API's default is "-created" (newest first). */
export const customerSorts = ["orders", "-orders", "total", "-total", "created", "-created"] as const satisfies readonly NonNullable<
  paths["/admin/customers"]["get"]["parameters"]["query"]
>["sort"][];
export type CustomerSort = (typeof customerSorts)[number];
export const DEFAULT_CUSTOMER_SORT: CustomerSort = "-created";

/** List filters (SRS §6.7), read from the URL with the API's own param names. `from` / `to`: sign-up days. */
export type CustomersQuery = {
  q?: string;
  type?: CustomerType;
  status?: AccountStatus;
  sort?: CustomerSort;
  from?: string;
  to?: string;
  page: number;
};

export function parseCustomersQuery(searchParams: Record<string, string | string[] | undefined>): CustomersQuery {
  const first = (key: string) => {
    const value = searchParams[key];
    return Array.isArray(value) ? value[0] : value;
  };
  return {
    q: z.string().trim().min(1).max(100).optional().catch(undefined).parse(first("q")),
    type: z.enum(customerTypes).optional().catch(undefined).parse(first("type")),
    status: z.enum(accountStatuses).optional().catch(undefined).parse(first("status")),
    sort: z.enum(customerSorts).optional().catch(undefined).parse(first("sort")),
    from: z.iso.date().optional().catch(undefined).parse(first("from")),
    to: z.iso.date().optional().catch(undefined).parse(first("to")),
    page: z.coerce.number().int().min(1).catch(1).parse(first("page") ?? 1),
  };
}

/** The list URL: empty values left out, page 1 is the default. */
export function customersHref(query: Partial<CustomersQuery>): string {
  const params = new URLSearchParams();
  if (query.q) params.set("q", query.q);
  if (query.type) params.set("type", query.type);
  if (query.status) params.set("status", query.status);
  if (query.sort && query.sort !== DEFAULT_CUSTOMER_SORT) params.set("sort", query.sort);
  if (query.from) params.set("from", query.from);
  if (query.to) params.set("to", query.to);
  if (query.page && query.page > 1) params.set("page", String(query.page));
  const search = params.toString();
  return search ? `/admin/customers?${search}` : "/admin/customers";
}

/** The customer's orders are paged in the customer page's own URL. */
export function customerHref(id: number, page = 1): string {
  return page > 1 ? `/admin/customers/${id}?page=${page}` : `/admin/customers/${id}`;
}

/* Forms. Limits are the contract's; messages are keys under Customers.form. The server checks again. */

export const emailSchema = z.object({
  email: z.string().trim().min(1, "emailRequired").max(190, "tooLong").email("emailFormat"),
});
export type EmailInput = z.infer<typeof emailSchema>;

/** "Another district" in the district list: the name is typed instead (ShopInput.district_other). */
export const OTHER_DISTRICT = "other";

export const shopSchema = z
  .object({
    shop_name: z.string().trim().min(1, "shopNameRequired").max(150, "tooLong"),
    governorate_id: z.string().min(1, "governorateRequired"),
    district: z.string(),
    district_other: z.string().trim().max(120, "tooLong"),
    address: z.string().trim().min(1, "addressRequired").max(255, "tooLong"),
  })
  .superRefine((value, context) => {
    if (!value.district) context.addIssue({ code: "custom", path: ["district"], message: "districtRequired" });
    else if (value.district === OTHER_DISTRICT && !value.district_other) {
      context.addIssue({ code: "custom", path: ["district_other"], message: "districtOtherRequired" });
    }
  });
export type ShopForm = z.infer<typeof shopSchema>;

export const emptyShopForm: ShopForm = { shop_name: "", governorate_id: "", district: "", district_other: "", address: "" };

export function shopToInput(form: ShopForm): ShopInput {
  const other = form.district === OTHER_DISTRICT;
  return {
    shop_name: form.shop_name.trim(),
    governorate_id: Number(form.governorate_id),
    district_id: other ? null : Number(form.district),
    district_other: other ? form.district_other.trim() : null,
    address: form.address.trim(),
  };
}
