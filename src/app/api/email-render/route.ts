import { createHmac, timingSafeEqual } from "node:crypto";
import { renderEmail } from "@/features/emails/render";
import { emailRequestSchema } from "@/features/emails/schemas";
import { env } from "@/lib/env";

/**
 * Every email is in Arabic (owner's decision, 2026-12-28), whatever language the API sends for the
 * recipient: an account opened on /en gets Arabic too.
 */
const emailLocale = "ar";

/**
 * POST /api/email-render (contract `x-email-render`, T27): the API asks for an email's subject and
 * HTML. Not for browsers: no session, no CORS. The signature is checked first, on the raw body:
 * X-Signature = hex(HMAC-SHA256(body, MAIL_RENDER_SECRET)). A wrong one is 401; any non-2xx makes
 * the API retry (1, 10, 30 minutes) and then log the email as failed.
 */
export async function POST(request: Request) {
  const secret = env.MAIL_RENDER_SECRET;
  if (!secret) return new Response(null, { status: 503 });

  const raw = await request.text();
  const expected = createHmac("sha256", secret).update(raw).digest("hex");
  const given = request.headers.get("x-signature") ?? "";
  if (given.length !== expected.length || !timingSafeEqual(Buffer.from(given), Buffer.from(expected))) {
    return new Response(null, { status: 401 });
  }

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return Response.json({ message: "Invalid JSON." }, { status: 422 });
  }
  const parsed = emailRequestSchema.safeParse(body);
  if (!parsed.success) return Response.json({ message: "Unknown event or data." }, { status: 422 });

  const { event, data } = parsed.data;
  return Response.json(renderEmail(event, emailLocale, data, env.NEXT_PUBLIC_SITE_URL));
}
