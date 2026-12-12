import "server-only";
import { z } from "zod";

/**
 * The only place that reads process.env (see CLAUDE.md, Environment).
 * Values are validated once at startup, so a missing or wrong variable fails fast with a clear message.
 * Server only: importing this file from a client component is a build error.
 */
const schema = z.object({
  API_URL: z.url(),
  NEXT_PUBLIC_SITE_URL: z.url(),
  // Optional until the features that need them are built (auth, revalidation).
  COOKIE_SECRET: z.string().min(32).optional(),
  REVALIDATE_SECRET: z.string().min(16).optional(),
  // Shared with the API: it signs each email it asks us to render (contract x-email-render, T27).
  MAIL_RENDER_SECRET: z.string().min(32).optional(),
});

const parsed = schema.safeParse({
  API_URL: process.env.API_URL,
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
  COOKIE_SECRET: process.env.COOKIE_SECRET || undefined,
  REVALIDATE_SECRET: process.env.REVALIDATE_SECRET || undefined,
  MAIL_RENDER_SECRET: process.env.MAIL_RENDER_SECRET || undefined,
});

if (!parsed.success) {
  const problems = parsed.error.issues.map((issue) => `  - ${issue.path.join(".")}: ${issue.message}`);
  throw new Error(`Invalid environment variables (check .env.local):\n${problems.join("\n")}`);
}

export const env = parsed.data;

/** True in `next build` / `next start`; false in `next dev`. Cookies are `secure` only in production. */
export const isProduction = process.env.NODE_ENV === "production";
