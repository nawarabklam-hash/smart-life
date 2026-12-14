/**
 * A link suggestion from an English name ("iPhone 15 Pro" -> "iphone-15-pro"): lower-case Latin
 * letters, digits and dashes, as the backend's slug rule allows. `max` is the field's length limit.
 */
export function slugFrom(name: string, max: number): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, max);
}
