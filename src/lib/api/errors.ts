import type { ApiErrorBody, ErrorCode } from "./types";

/**
 * Every failed API call becomes an ApiError (CLAUDE.md, Errors).
 * - `code` is the contract's error code. It is `null` when the server sent no error body
 *   (network failure, timeout, a non-JSON reply): then `status` is 0 or the HTTP status.
 * - `message` is the server's translated message, ready to show as is. Empty when `code` is null:
 *   the UI then shows its own generic message from messages/*.json.
 */
export class ApiError extends Error {
  readonly status: number;
  readonly code: ErrorCode | null;
  readonly details: Record<string, unknown>;

  constructor(status: number, body: ApiErrorBody | null) {
    super(body?.message ?? "");
    this.name = "ApiError";
    this.status = status;
    this.code = body?.code ?? null;
    this.details = body?.details ?? {};
  }

  /** Field errors of VALIDATION_FAILED: `{ field: [messages] }`. */
  get fieldErrors(): Record<string, string[]> {
    if (this.code !== "VALIDATION_FAILED") return {};
    const result: Record<string, string[]> = {};
    for (const [field, messages] of Object.entries(this.details)) {
      if (Array.isArray(messages)) result[field] = messages.filter((m): m is string => typeof m === "string");
    }
    return result;
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

/** Reads `{ code, message, details }` from a failed response, or null if it is not one. */
/** An error body from raw text (an XMLHttpRequest upload has no Response to read). */
export function parseErrorBody(text: string): ApiErrorBody | null {
  try {
    const body: unknown = JSON.parse(text);
    if (isErrorBody(body)) return body;
  } catch {
    // Not JSON.
  }
  return null;
}

export async function readErrorBody(response: Response): Promise<ApiErrorBody | null> {
  try {
    const body: unknown = await response.json();
    if (isErrorBody(body)) return body;
  } catch {
    // Not JSON (e.g. a proxy's HTML error page).
  }
  return null;
}

function isErrorBody(value: unknown): value is ApiErrorBody {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return typeof record.code === "string" && typeof record.message === "string";
}
