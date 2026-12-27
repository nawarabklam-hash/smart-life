import { NextResponse, type NextRequest } from "next/server";
import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

const storeLanguages = createMiddleware(routing);

/** Same name as ADMIN_COOKIE in features/admin/auth/session.ts (that file is server-only). */
const ADMIN_COOKIE = "sl_admin";
const publicAdminPages = new Set(["/admin/login", "/admin/forgot-password", "/admin/reset-password"]);

/**
 * Runs before every page.
 * - Store: adds the language to the URL ("/" -> "/ar", TD §8.2).
 * - Admin: without the admin cookie, go straight to the login page. This is only a quick first
 *   check; the real check is on the server in app/admin/(panel)/layout.tsx.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    // Pages for someone not signed in yet: sign in, and set a password from an emailed link.
    const isPublic = publicAdminPages.has(pathname);
    if (!isPublic && !request.cookies.has(ADMIN_COOKIE)) {
      return NextResponse.redirect(new URL("/admin/login", request.url));
    }
    return NextResponse.next();
  }

  return storeLanguages(request);
}

export const config = {
  // Skip API routes, Next internals and files with an extension (robots.txt, images...).
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
