import type { components } from "./schema";

/**
 * Short names for types generated from openapi.yaml (schema.d.ts is generated: run `npm run gen:api`).
 * Never write API types by hand: add an alias here instead.
 */
type Schemas = components["schemas"];

export type ApiErrorBody = Schemas["Error"];
export type ErrorCode = Schemas["ErrorCode"];
export type PaginationMeta = Schemas["PaginationMeta"];
export type Money = Schemas["Money"];
export type Locale = Schemas["Locale"];

/** Single response: `{ data }`. */
export type ItemResponse<T> = { data: T };
/** List response: `{ data, meta: { page, per_page, total } }`. */
export type ListResponse<T> = { data: T[]; meta: PaginationMeta };
