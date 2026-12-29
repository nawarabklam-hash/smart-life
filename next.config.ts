import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { pageKeys } from "./src/features/pages/keys";

// Points next-intl at src/i18n/request.ts (messages per language).
const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

/**
 * What the browser may load. Report-Only for now: a breach is written in the browser console and
 * nothing is blocked, until the map, the pictures and the editor are checked against it.
 * Pictures come from the API's address or Cloudinary, so any https address. Next's own inline
 * scripts need 'unsafe-inline' (a nonce would make every page dynamic). Google's addresses are
 * the visitor count (lib/analytics.ts).
 */
const contentPolicy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self'",
  "connect-src 'self' https://www.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com",
  "worker-src 'self' blob:",
].join("; ");

const securityHeaders = [
  // Enforced: no other site may frame ours (clickjacking), move our links or receive our forms.
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'" },
  { key: "Content-Security-Policy-Report-Only", value: contentPolicy },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Other sites get our address only, never the page: a password reset link carries its token.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
  // Camera: barcode scan. Location: the checkout map. Ours only.
  { key: "Permissions-Policy", value: "camera=(self), geolocation=(self), microphone=(), payment=(), usb=()" },
];

const nextConfig: NextConfig = {
  // The idle badge covers the first or last phone navigation tab.
  devIndicators: false,
  poweredByHeader: false,
  // Production only: development needs eval and plain http.
  headers: async () =>
    process.env.NODE_ENV === "production"
      ? [
          // Pages and routes only: a page loads about 20 build files, which have no use for these.
          { source: "/((?!_next/static/).*)", headers: securityHeaders },
          { source: "/_next/static/:path*", headers: [{ key: "X-Content-Type-Options", value: "nosniff" }] },
        ]
      : [],
  /*
   * Static pages are only the four keys of features/pages/keys.ts. Any other /{locale}/pages/{x} goes
   * to the catch-all not-found route before streaming starts, so it answers a real 404 (with Cache
   * Components a notFound() at request time would answer 200 + noindex). Here and not in proxy.ts: its
   * rewrite is an absolute address, and behind the server's nginx (https outside, http inside) Next took
   * it for another site and answered 500.
   */
  rewrites: async () => ({
    beforeFiles: [{ source: `/:locale(ar|en)/pages/:key((?!(?:${pageKeys.join("|")})$)[^/]+)`, destination: "/:locale/not-found" }],
    afterFiles: [],
    fallback: [],
  }),
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  // forbidden() and forbidden.tsx: a staff account on an owner's page sees "owner only" (owner, 2026-12-16).
  // serverActions: the trader's sign-up carries an optional commercial register photo (compressed in
  // the browser first); the default 1 MB limit would refuse a large one.
  experimental: { authInterrupts: true, serverActions: { bodySizeLimit: "6mb" } },
  // Dev logs print server action arguments, which include the admin password at login. Keep them off.
  logging: { serverFunctions: false },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default withNextIntl(nextConfig);
