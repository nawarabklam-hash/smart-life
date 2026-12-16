import type { NextRequest } from "next/server";
import { env } from "@/lib/env";
import { ADMIN_COOKIE } from "@/features/admin/auth/session";
import { adminLocale } from "@/features/admin/i18n";

/**
 * Admin BFF (CLAUDE.md, Admin panel): the browser calls /api/admin/<path>, this route adds the admin
 * token from the httpOnly cookie and forwards to the API's /admin/<path>. The token never reaches
 * browser JavaScript, and the backend checks every ability itself.
 *
 * Sign-in and sign-out stay in the server actions (features/admin/auth/actions.ts), never here.
 */

const TIMEOUT_MS = 10_000;
/** Uploads (multipart): the API converts the image to WebP and stores it, which takes longer. */
const UPLOAD_TIMEOUT_MS = 60_000;
/** A CSV export (audit log) can hold many rows. */
const EXPORT_TIMEOUT_MS = 60_000;

async function forward(request: NextRequest, ctx: RouteContext<"/api/admin/[...path]">) {
  const { path } = await ctx.params;

  // Only plain segments: no "..", which would let the URL climb out of /admin.
  if (path.length === 0 || path.some((s) => s === "." || s === ".." || s === "") || path[0] === "auth") {
    return errorResponse(404);
  }

  // Cookies are SameSite=Lax, which already blocks cross-site POSTs; this also refuses a
  // state-changing call whose Origin is another site.
  if (request.method !== "GET") {
    const origin = request.headers.get("origin");
    if (origin !== null && origin !== request.nextUrl.origin) return errorResponse(403);
  }

  const token = request.cookies.get(ADMIN_COOKIE)?.value;
  if (!token) return errorResponse(401);

  const headers: Record<string, string> = {
    Accept: "application/json",
    "Accept-Language": adminLocale,
    Authorization: `Bearer ${token}`,
  };
  const contentType = request.headers.get("content-type");
  if (contentType) headers["Content-Type"] = contentType;

  const url = `${env.API_URL}/admin/${path.map(encodeURIComponent).join("/")}${request.nextUrl.search}`;
  const hasBody = request.method !== "GET" && request.method !== "HEAD";

  let response: Response;
  try {
    response = await fetch(url, {
      method: request.method,
      headers,
      body: hasBody ? await request.arrayBuffer() : undefined,
      signal: AbortSignal.timeout(
        contentType?.startsWith("multipart/form-data") ? UPLOAD_TIMEOUT_MS : path.at(-1) === "export" ? EXPORT_TIMEOUT_MS : TIMEOUT_MS,
      ),
    });
  } catch {
    return errorResponse(502);
  }

  // Pass the API's status and body through as they are (errors keep { code, message }; a CSV keeps its file name).
  const passed: Record<string, string> = {
    "Content-Type": response.headers.get("content-type") ?? "application/json",
    "Cache-Control": "no-store",
  };
  const disposition = response.headers.get("content-disposition");
  if (disposition) passed["Content-Disposition"] = disposition;
  return new Response(response.status === 204 ? null : response.body, { status: response.status, headers: passed });
}

/** Our own refusals carry no error body: the client keys on the status and shows its generic message. */
function errorResponse(status: number) {
  return new Response(null, { status, headers: { "Cache-Control": "no-store" } });
}

export { forward as GET, forward as POST, forward as PUT, forward as PATCH, forward as DELETE };
