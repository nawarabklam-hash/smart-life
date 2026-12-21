"use client";

/**
 * Which cart the browser uses: the account's (on the server) or the guest's (in the browser).
 * The session cookie is httpOnly, so the browser cannot read it: the server tells us once per page
 * through <CartSessionSync> (rendered inside <Suspense> in the layout). Until then: "unknown".
 * A 401 from the account cart (an expired or revoked token) switches to "guest" for this tab.
 */
export type CartMode = "unknown" | "guest" | "user";

let mode: CartMode = "unknown";
const listeners = new Set<() => void>();

export const cartSession = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  getSnapshot: (): CartMode => mode,
  getServerSnapshot: (): CartMode => "unknown",
  set(next: CartMode) {
    if (next === mode) return;
    mode = next;
    listeners.forEach((listener) => listener());
  },
  /** The mode once it is known (an add-to-cart tapped while the page is still loading waits for it). */
  whenKnown(): Promise<Exclude<CartMode, "unknown">> {
    if (mode !== "unknown") return Promise.resolve(mode);
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        unsubscribe();
        resolve("guest");
      }, 5000);
      const unsubscribe = cartSession.subscribe(() => {
        if (mode === "unknown") return;
        clearTimeout(timer);
        unsubscribe();
        resolve(mode);
      });
    });
  },
};
