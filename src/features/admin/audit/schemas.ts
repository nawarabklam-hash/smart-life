import { z } from "zod";
import type { components } from "@/lib/api/schema";

export type AuditLog = components["schemas"]["AuditLog"];
export type AuditType = AuditLog["type"];

/** The contract's AdminPerPage maximum. */
export const AUDIT_PER_PAGE = 25;

/** The `type` filter's values, in the order of the screen's menu (contract, T28). */
export const auditTypes = [
  "order",
  "product",
  "price",
  "catalog",
  "trader",
  "customer",
  "coupon",
  "content",
  "location",
  "staff",
  "settings",
] as const satisfies readonly AuditType[];

/**
 * Filters of the audit log (SRS §6.13), read from the URL with the API's own param names.
 * Dates are Damascus days (Y-m-d). "to" before "from" is the server's to refuse (VALIDATION_FAILED).
 */
export type AuditQuery = { actor?: number; type?: AuditType; from?: string; to?: string; page: number };

/** Filter keys without the page: used to count the active filters. */
export const auditFilterKeys = ["actor", "type", "from", "to"] as const;

export function parseAuditQuery(searchParams: Record<string, string | string[] | undefined>): AuditQuery {
  const first = (key: string) => {
    const value = searchParams[key];
    return Array.isArray(value) ? value[0] : value;
  };
  const optional = <T extends z.ZodType>(schema: T) => schema.optional().catch(undefined);
  return {
    actor: optional(z.coerce.number().int().positive()).parse(first("actor") || undefined),
    type: optional(z.enum(auditTypes)).parse(first("type")),
    from: optional(z.iso.date()).parse(first("from")),
    to: optional(z.iso.date()).parse(first("to")),
    page: z.coerce.number().int().min(1).catch(1).parse(first("page") ?? 1),
  };
}

/** The list URL: empty values left out, page 1 is the default. */
export function auditHref(query: Partial<AuditQuery>): string {
  const params = new URLSearchParams();
  for (const key of [...auditFilterKeys, "page"] as const) {
    const value = query[key];
    if (value === undefined || (key === "page" && value === 1)) continue;
    params.set(key, String(value));
  }
  const search = params.toString();
  return search ? `/admin/audit?${search}` : "/admin/audit";
}

/** Admin pages per subject type, for a subject that has its own page. */
const subjectPages: Partial<Record<string, string>> = {
  order: "/admin/orders",
  product: "/admin/products",
  category: "/admin/categories",
  brand: "/admin/brands",
  option_type: "/admin/option-types",
  coupon: "/admin/coupons",
  trader: "/admin/traders",
  user: "/admin/customers",
  governorate: "/admin/locations",
};

/**
 * For "*.sorted" the subject id is the group's owner (contract, T28): the parent category, the
 * option type, the product or the governorate. These are the owners' pages.
 */
const sortedOwnerPages: Partial<Record<string, string>> = {
  category: "/admin/categories",
  option_value: "/admin/option-types",
  product_image: "/admin/products",
  district: "/admin/locations",
};

/** Sections that have one page, whatever the id. */
const sectionPages: Partial<Record<string, string>> = {
  staff: "/admin/staff",
  setting: "/admin/settings",
};

/**
 * The page of the row's subject, or null when there is none to open: a deleted item, or a subject
 * without its own page (a variant, an image, a district: the row does not say whose they are).
 */
export function subjectHref(log: Pick<AuditLog, "action" | "subject_type" | "subject_id">): string | null {
  if (log.action.endsWith(".deleted")) return null;
  const section = sectionPages[log.subject_type];
  if (section) return section;
  if (log.action.endsWith(".sorted")) {
    // No owner: the top level of categories, or all the brands.
    if (log.subject_id == null) return subjectPages[log.subject_type] ?? null;
    const owner = sortedOwnerPages[log.subject_type];
    return owner ? `${owner}/${log.subject_id}` : null;
  }
  const base = subjectPages[log.subject_type];
  return base && log.subject_id != null ? `${base}/${log.subject_id}` : null;
}
