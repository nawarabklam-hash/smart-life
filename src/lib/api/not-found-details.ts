import "server-only";
import { cache } from "react";

/**
 * The `details` of the last 404 in this request (REQ14 2: an admin item that was deleted says when
 * and by whom). `apiFetch` keeps them before it calls notFound(), and a not-found page reads them:
 * React `cache` gives each request its own box, so one request never sees another's.
 */
const box = cache((): { details: Record<string, unknown> | null } => ({ details: null }));

export function rememberNotFound(details: Record<string, unknown> | undefined): void {
  box().details = details ?? null;
}

export function lastNotFoundDetails(): Record<string, unknown> | null {
  return box().details;
}
