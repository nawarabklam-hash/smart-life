import { ApiError, readErrorBody } from "./errors";
import { buildQuery, type Query } from "./query";

/**
 * Browser calls (CLAUDE.md, Data layers). Never to the API directly: always to one of our BFF routes,
 * which add the token from the httpOnly cookie.
 * - "/api/admin": the admin panel (app/api/admin/[...path])
 * - "/api/proxy": the store (built with the accounts feature)
 * Used only by `features/*\/hooks.ts`. Components never call this directly.
 */

const TIMEOUT_MS = 10_000;

export type Bff = "/api/admin" | "/api/proxy";

export type ClientRequest = {
  bff: Bff;
  /** Path under the BFF, e.g. "/notifications". */
  path: string;
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  query?: Query;
  body?: unknown;
};

export async function clientFetch<T>({ bff, path, method = "GET", query, body }: ClientRequest): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${bff}${path}${buildQuery(query)}`, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new ApiError(0, null);
  }

  if (!response.ok) throw new ApiError(response.status, await readErrorBody(response));
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

/** GET shortcut. */
export function clientGet<T>(request: Omit<ClientRequest, "method" | "body">): Promise<T> {
  return clientFetch<T>({ ...request, method: "GET" });
}
