/**
 * Builds a query string in the shapes the contract uses:
 * - plain values:        `page=2`, `sort=newest`
 * - booleans:            `available=1` (false is left out)
 * - arrays:              `brand[]=3&brand[]=7` (the key already ends with [] in the contract)
 * - objects of arrays:   `opt[1][]=5&opt[1][]=6&opt[2][]=9` (deepObject)
 * Empty values (undefined, null, "", []) are left out.
 */
export type QueryValue =
  | string
  | number
  | boolean
  | null
  | undefined
  | ReadonlyArray<string | number>
  | Readonly<Record<string, ReadonlyArray<string | number>>>;

export type Query = Readonly<Record<string, QueryValue>>;

export function buildQuery(query: Query | undefined): string {
  if (!query) return "";
  const params = new URLSearchParams();

  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === "" || value === false) continue;

    if (value === true) {
      params.append(key, "1");
    } else if (typeof value === "string" || typeof value === "number") {
      params.append(key, String(value));
    } else if (isList(value)) {
      for (const item of value) params.append(key, String(item));
    } else {
      for (const [subKey, items] of Object.entries(value)) {
        for (const item of items) params.append(`${key}[${subKey}][]`, String(item));
      }
    }
  }

  const result = params.toString();
  return result ? `?${result}` : "";
}

function isList(value: unknown): value is ReadonlyArray<string | number> {
  return Array.isArray(value);
}
