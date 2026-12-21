import { getStoreToken } from "@/features/account/session";
import { CartSessionSync } from "./CartSessionSync";

/**
 * Server side of the cart's session: is there a session cookie? Only the cookie is read (no API
 * call), per request, so render it inside <Suspense>. An expired token is found by the first cart
 * call (401), which turns the tab into a guest.
 */
export async function CartSession() {
  const token = await getStoreToken();
  return <CartSessionSync signedIn={token !== null} />;
}
