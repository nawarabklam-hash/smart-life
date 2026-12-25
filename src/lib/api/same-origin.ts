import "server-only";
import type { NextRequest } from "next/server";
import { env, isProduction } from "@/lib/env";

const siteOrigin = new URL(env.NEXT_PUBLIC_SITE_URL).origin;

/**
 * For the BFF routes: a state-changing request sent by a page of another site. Cookies are
 * SameSite=Lax, which already blocks cross-site POSTs; this is the second check.
 *
 * Compared with the public address, not `request.nextUrl.origin`: behind nginx that is the internal
 * one (https://localhost:3000), so every real save was refused. In development the address the
 * browser used also counts (another port, or the computer's IP from a phone).
 */
export function isCrossSiteWrite(request: NextRequest): boolean {
  if (request.method === "GET" || request.method === "HEAD") return false;
  const origin = request.headers.get("origin");
  if (origin === null || origin === siteOrigin) return false;
  return isProduction || origin !== request.nextUrl.origin;
}
