import "server-only";
import { isIP } from "node:net";
import { headers } from "next/headers";

/**
 * The visitor's address, for the API's per-address limits (contract: 10 sign-ins a minute). Without
 * it the API only sees our own server, and all visitors share one limit.
 *
 * nginx adds the address it saw at the end of X-Forwarded-For. Anything before that was sent by the
 * browser and can be made up, so only the last one is used.
 */
export function clientIpOf(incoming: Headers): string | undefined {
  const last = incoming.get("x-forwarded-for")?.split(",").at(-1)?.trim();
  return last && isIP(last) ? last : undefined;
}

/** The same, inside a server action. Reads headers: never inside "use cache". */
export async function getClientIp(): Promise<string | undefined> {
  return clientIpOf(await headers());
}
