import { ApiError, parseErrorBody, readErrorBody } from "./errors";
import { buildQuery, type Query } from "./query";

/**
 * Browser calls (CLAUDE.md, Data layers). Never to the API directly: always to one of our BFF routes,
 * which add the token from the httpOnly cookie.
 * - "/api/admin": the admin panel (app/api/admin/[...path])
 * - "/api/proxy": the store (app/api/proxy/[...path]); pass `locale` for translated fields and messages
 * Used only by `features/*\/hooks.ts`. Components never call this directly.
 */

const TIMEOUT_MS = 10_000;
/** An image upload sends up to 5 MB and the server converts it: it gets longer. */
const UPLOAD_TIMEOUT_MS = 60_000;

export type Bff = "/api/admin" | "/api/proxy";

export type ClientRequest = {
  bff: Bff;
  /** Path under the BFF, e.g. "/notifications". */
  path: string;
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  query?: Query;
  /** JSON, or FormData for a file upload (the browser then sets the multipart Content-Type). */
  body?: unknown;
  /** Store only: sent as Accept-Language, which the store BFF passes on to the API. */
  locale?: "ar" | "en";
};

export async function clientFetch<T>({ bff, path, method = "GET", query, body, locale }: ClientRequest): Promise<T> {
  const upload = body instanceof FormData;
  const headers: Record<string, string> = {};
  if (body !== undefined && !upload) headers["Content-Type"] = "application/json";
  if (locale) headers["Accept-Language"] = locale;
  let response: Response;
  try {
    response = await fetch(`${bff}${path}${buildQuery(query)}`, {
      method,
      headers,
      body: body === undefined ? undefined : upload ? body : JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(upload ? UPLOAD_TIMEOUT_MS : TIMEOUT_MS),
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

/**
 * A file upload that reports its progress (0 to 1), for the product images. `fetch` cannot report
 * upload progress, so this one helper uses XMLHttpRequest (CLAUDE.md: the only exception). Same BFF,
 * same timeout and the same ApiError as `clientFetch`.
 */
export function clientUpload<T>({
  bff,
  path,
  body,
  onProgress,
}: {
  bff: Bff;
  path: string;
  body: FormData;
  onProgress: (fraction: number) => void;
}): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("POST", `${bff}${path}`);
    request.timeout = UPLOAD_TIMEOUT_MS;
    request.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(event.loaded / event.total);
    };
    request.onload = () => {
      if (request.status >= 200 && request.status < 300) {
        try {
          resolve((request.responseText ? JSON.parse(request.responseText) : undefined) as T);
        } catch {
          reject(new ApiError(0, null));
        }
        return;
      }
      reject(new ApiError(request.status, parseErrorBody(request.responseText)));
    };
    request.onerror = () => reject(new ApiError(0, null));
    request.ontimeout = () => reject(new ApiError(0, null));
    request.send(body);
  });
}
