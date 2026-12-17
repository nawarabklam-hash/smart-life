import type { StoreUser } from "../session";

/** What the header needs about the signed-in account (no more reaches the browser). */
export type AccountSummary = Pick<StoreUser, "name" | "email" | "trader_status">;

export function toSummary(user: StoreUser): AccountSummary {
  return {
    name: user.name,
    email: user.email,
    trader_status: user.trader_status ?? null,
  };
}
