import type { NextRequest } from "next/server";
import { STORE_COOKIE } from "@/features/account/session";
import { routing } from "@/i18n/routing";
import { env } from "@/lib/env";

/**
 * Store BFF (TD §1.1, CLAUDE.md Rendering and caching): client components call /api/proxy/<path>,
 * this route adds the customer's token from the httpOnly cookie (when signed in) and forwards to the
 * API's /<path>. The token never reaches browser JavaScript.
 *
 * Sign-in, sign-up and sign-out stay in the server actions (features/account/actions.ts), never here,
 * and the admin API is never reachable through this route.
 */

const TIMEOUT_MS = 10_000;
const UPLOAD_TIMEOUT_MS = 60_000;

async function forward(request: NextRequest, ctx: RouteContext<"/api/proxy/[...path]">) {
  const { path } = await ctx.params;

  // Only plain segments (no "..", which would let the URL climb out), and never auth or admin paths.
  if (path.length === 0 || path.some((s) => s === "." || s === ".." || s === "") || path[0] === "auth" || path[0] === "admin") {
    return errorResponse(404);
  }

  // Cookies are SameSite=Lax, which already blocks cross-site POSTs; this also refuses a
  // state-changing call whose Origin is another site.
  if (request.method !== "GET") {
    const origin = request.headers.get("origin");
    if (origin !== null && origin !== request.nextUrl.origin) return errorResponse(403);
  }

  const language = request.headers.get("accept-language");
  const headers: Record<string, string> = {
    Accept: "application/json",
    "Accept-Language": language === "en" ? "en" : routing.defaultLocale,
  };
  const token = request.cookies.get(STORE_COOKIE)?.value;
  if (token) headers.Authorization = `Bearer ${token}`;
  const contentType = request.headers.get("content-type");
  if (contentType) headers["Content-Type"] = contentType;

  const url = `${env.API_URL}/${path.map(encodeURIComponent).join("/")}${request.nextUrl.search}`;
  const hasBody = request.method !== "GET" && request.method !== "HEAD";

  let response: Response;
  try {
    response = await fetch(url, {
      method: request.method,
      headers,
      body: hasBody ? await request.arrayBuffer() : undefined,
      signal: AbortSignal.timeout(contentType?.startsWith("multipart/form-data") ? UPLOAD_TIMEOUT_MS : TIMEOUT_MS),
    });
  } catch {
    return errorResponse(502);
  }

  // Pass the API's status and body through as they are (errors keep { code, message }).
  return new Response(response.status === 204 ? null : response.body, {
    status: response.status,
    headers: {
      "Content-Type": response.headers.get("content-type") ?? "application/json",
      "Cache-Control": "no-store",
    },
  });
}

/** Our own refusals carry no error body: the client keys on the status and shows its generic message. */
function errorResponse(status: number) {
  return new Response(null, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export { forward as GET, forward as POST, forward as PUT, forward as PATCH, forward as DELETE };
