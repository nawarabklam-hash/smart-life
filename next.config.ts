import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

// Points next-intl at src/i18n/request.ts (messages per language).
const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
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
