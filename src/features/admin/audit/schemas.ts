import { z } from "zod";
import type { components } from "@/lib/api/schema";

export type AuditLog = components["schemas"]["AuditLog"];
export type AuditType = AuditLog["type"];

/** 50 rows per page on this endpoint (REQ13 28); "show more" asks for one more page. */
export const AUDIT_PER_PAGE = 50;
export const AUDIT_PAGES_PER_LOAD = 1;

/** The `kind` filter (REQ13 25): the server's grouping of actions; `access` = a refused page (REQ14 1). */
export const auditKinds = ["create", "update", "status", "remove", "access"] as const;
export type AuditKindFilter = (typeof auditKinds)[number];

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

/** The period menu (owner's design): today, the last 7 days (default), the last 30 days, or two dates. */
export const auditPeriods = ["today", "7d", "30d", "custom"] as const;
export type AuditPeriod = (typeof auditPeriods)[number];
export const DEFAULT_AUDIT_PERIOD: AuditPeriod = "7d";

/**
 * Filters of the audit log (SRS §6.13), kept in the URL: `actor` and `type` with the API's own names,
 * `period`, and `from` / `to` (Damascus days) for a custom period. The staff page links ?actor={id}.
 */
export type AuditQuery = { actor?: number; type?: AuditType; kind?: AuditKindFilter; q?: string; period: AuditPeriod; from?: string; to?: string };

/** What the API gets: the period turned into Damascus days. */
export type AuditApiQuery = { actor?: number; type?: AuditType; kind?: AuditKindFilter; q?: string; from?: string; to?: string };

export function parseAuditQuery(searchParams: Record<string, string | string[] | undefined>): AuditQuery {
  const first = (key: string) => {
    const value = searchParams[key];
    return Array.isArray(value) ? value[0] : value;
  };
  const optional = <T extends z.ZodType>(schema: T) => schema.optional().catch(undefined);
  const from = optional(z.iso.date()).parse(first("from"));
  const to = optional(z.iso.date()).parse(first("to"));
  // Dates in the URL without a period (an old link) mean a custom period.
  const period = optional(z.enum(auditPeriods)).parse(first("period")) ?? (from || to ? "custom" : DEFAULT_AUDIT_PERIOD);
  return {
    actor: optional(z.coerce.number().int().positive()).parse(first("actor") || undefined),
    type: optional(z.enum(auditTypes)).parse(first("type")),
    kind: optional(z.enum(auditKinds)).parse(first("kind")),
    q: optional(z.string().trim().min(1).max(100)).parse(first("q")),
    period,
    from: period === "custom" ? from : undefined,
    to: period === "custom" ? to : undefined,
  };
}

/** The list URL: empty values and the default period left out. */
export function auditHref(query: Partial<AuditQuery>): string {
  const params = new URLSearchParams();
  if (query.actor) params.set("actor", String(query.actor));
  if (query.type) params.set("type", query.type);
  if (query.kind) params.set("kind", query.kind);
  if (query.q) params.set("q", query.q);
  if (query.period && query.period !== DEFAULT_AUDIT_PERIOD) params.set("period", query.period);
  if (query.period === "custom") {
    if (query.from) params.set("from", query.from);
    if (query.to) params.set("to", query.to);
  }
  const search = params.toString();
  return search ? `/admin/audit?${search}` : "/admin/audit";
}

/** True when anything narrows the list beyond the default period. */
export const isAuditFiltered = (query: AuditQuery) => Boolean(query.actor || query.type || query.kind || query.q || query.period !== DEFAULT_AUDIT_PERIOD);

/** The CSV of the same filters (REQ13 27), downloaded through the admin BFF. */
export function auditExportHref(query: AuditApiQuery): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) if (value !== undefined && value !== "") params.set(key, String(value));
  const search = params.toString();
  return search ? `/api/admin/audit-logs/export?${search}` : "/api/admin/audit-logs/export";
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
export function subjectHref(log: Pick<AuditLog, "action" | "subject_type" | "subject_id" | "subject_deleted">): string | null {
  if (log.subject_deleted || log.action.endsWith(".deleted")) return null;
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
