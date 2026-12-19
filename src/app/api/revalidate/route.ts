import { createHash, timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";
import { z } from "zod";
import { env } from "@/lib/env";

/** The contract's body: the tags to refresh (`product:12`, `category:3`, `home`, `exchange-rate`...). */
const bodySchema = z.object({ tags: z.array(z.string().min(1).max(256)).max(500) });

/**
 * POST /api/revalidate (contract `x-revalidate`, TD §8.2): the API calls it from its queue after a
 * change in the panel, with `{ "tags": [...] }` and `X-Revalidate-Secret`. Not for browsers: no
 * session, no CORS (proxy.ts skips /api). The secret is compared in constant time; a wrong one is 401.
 * Any non-2xx makes the API retry (10, 30, 60, 120 seconds).
 *
 * `{ expire: 0 }`: the next visitor waits for fresh data instead of seeing the old page once more
 * (Next's "max" profile would serve it stale one more time). A deleted picture, a new price or a
 * hidden product must not show again after the owner saved.
 */
export async function POST(request: Request) {
  const secret = env.REVALIDATE_SECRET;
  if (!secret) return new Response(null, { status: 503 });

  if (!sameSecret(request.headers.get("x-revalidate-secret") ?? "", secret)) {
    return new Response(null, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ message: "Invalid JSON." }, { status: 422 });
  }
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) return Response.json({ message: "Expected { tags: string[] }." }, { status: 422 });

  const tags = [...new Set(parsed.data.tags)];
  for (const tag of tags) revalidateTag(tag, { expire: 0 });
  return Response.json({ revalidated: tags.length });
}

/** Constant-time comparison; hashing both first gives equal lengths, so the length leaks nothing. */
function sameSecret(given: string, expected: string): boolean {
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(given), digest(expected));
}
