import type { components } from "@/lib/api/schema";

type Ability = components["schemas"]["Ability"];

/**
 * What a staff account may do (SRS §6.1, the backend's App\Auth\Abilities): the owner has every
 * ability, staff only these. The server is the one that refuses; this list only explains it on the
 * staff page. Change it here when the matrix changes.
 */
export const staffAbilities: readonly Ability[] = [
  "orders.manage",
  "products.manage",
  "catalog.manage",
  "customers.view",
  "locations.manage",
  "content.manage",
];

/** The abilities the staff page names, in this order. Each one shows ✓ or ✗ from staffAbilities. */
export const shownAbilities = [
  "orders.manage",
  "products.manage",
  "catalog.manage",
  "customers.view",
  "locations.manage",
  "content.manage",
  "prices.manage",
  "traders.manage",
  "coupons.manage",
  "settings.manage",
] as const satisfies readonly Ability[];

export function staffCan(ability: Ability): boolean {
  return staffAbilities.includes(ability);
}
