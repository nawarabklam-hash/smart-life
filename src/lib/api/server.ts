import "server-only";
import { notFound } from "next/navigation";
import { env } from "@/lib/env";
import { ApiError, readErrorBody } from "./errors";
import { buildQuery, type Query } from "./query";
import type { Locale } from "./types";

/**
 * Server-side calls to the backend API (CLAUDE.md, Data layers).
 * Used only by `features/*\/services.ts`. Components never call this directly.
 *
 * Caching (Cache Components): this wrapper never caches. A public service opts in with
 * "use cache" + cacheLife + cacheTag. A call with a `token` must never run inside "use cache".
 */

const TIMEOUT_MS = 10_000;
/** A multipart request carries an image the API converts and stores: it gets longer. */
const UPLOAD_TIMEOUT_MS = 60_000;
/**
 * The calls that carry our secret key (REQ20), and no others: every visitor's search comes from this one
 * address, and the key gives this server its own limit, 600 a minute instead of 60.
 */
const STOREFRONT_KEY_PATHS: ReadonlySet<string> = new Set(["/search", "/search/facets"]);

type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export type ApiRequest = {
  /** Path under /api/v1, e.g. "/categories" or `/products/${slug}`. */
  path: string;
  /** Sent as Accept-Language: the server returns translated fields and messages. */
  locale: Locale;
  method?: Method;
  query?: Query;
  /** JSON body for POST / PUT / PATCH, or FormData for a multipart upload (fetch sets its Content-Type). */
  body?: unknown;
  /** Sanctum token of the signed-in user. Never inside "use cache". */
  token?: string;
  /** The visitor's address (`getClientIp`), for calls the API limits per address. Never inside "use cache". */
  clientIp?: string;
  /**
   * By default a 404 renders the not-found page. Set true when the service handles 404 itself
   * (e.g. PRODUCT_UNAVAILABLE shows its own page): the ApiError is thrown instead.
   */
  handleNotFound?: boolean;
};

export async function apiFetch<T>(request: ApiRequest): Promise<T> {
  const { path, locale, method = "GET", query, body, token, clientIp, handleNotFound = false } = request;

  const headers: Record<string, string> = {
    Accept: "application/json",
    "Accept-Language": locale,
  };
  const multipart = body instanceof FormData;
  if (body !== undefined && !multipart) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;
  if (clientIp) headers["X-Forwarded-For"] = clientIp;
  if (env.STOREFRONT_KEY && STOREFRONT_KEY_PATHS.has(path)) headers["X-Storefront-Key"] = env.STOREFRONT_KEY;

  let response: Response;
  try {
    response = await fetch(`${env.API_URL}${path}${buildQuery(query)}`, {
      method,
      headers,
      body: body === undefined ? undefined : multipart ? body : JSON.stringify(body),
      signal: AbortSignal.timeout(multipart ? UPLOAD_TIMEOUT_MS : TIMEOUT_MS),
    });
  } catch {
    // Network failure or timeout: no server body.
    throw new ApiError(0, null);
  }

  if (!response.ok) {
    if (response.status === 404 && !handleNotFound) notFound();
    throw new ApiError(response.status, await readErrorBody(response));
  }

  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

/** GET shortcut. */
export function apiGet<T>(request: Omit<ApiRequest, "method" | "body">): Promise<T> {
  return apiFetch<T>({ ...request, method: "GET" });
}
