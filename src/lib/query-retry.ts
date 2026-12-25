import { isApiError } from "@/lib/api/errors";

/**
 * TanStack Query's `retry` for the store and the admin panel: one more try for a network failure or a
 * server error, never for a refusal (401, 403, 422, 429...), which would only repeat.
 */
export function retryOnce(failures: number, error: unknown): boolean {
  return failures < 1 && !(isApiError(error) && error.status >= 400 && error.status < 500);
}
