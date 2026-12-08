import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

/** Adds the language to store URLs: "/" redirects to "/ar" (TD §8.2). */
export const proxy = createMiddleware(routing);

export const config = {
  // Store pages only. Skip API routes, the admin panel, Next internals and files with an extension.
  matcher: ["/((?!api|admin|_next|_vercel|.*\\..*).*)"],
};
