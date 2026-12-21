"use client";

import { useMergeOnSignIn } from "../hooks";

/**
 * Tells the browser which cart to use (the session cookie is httpOnly, so only the server knows),
 * and merges a guest's cart into the account right after a sign-in or sign-up. Renders nothing.
 */
export function CartSessionSync({ signedIn }: { signedIn: boolean }) {
  useMergeOnSignIn(signedIn);
  return null;
}
