/**
 * Spotting a typed district that is already in the official list under a slightly different spelling
 * ("مزة" / "المزة"), to suggest it instead of adding a copy (owner's design). Only a hint on the
 * screen: what is saved and how orders are grouped is the server's.
 */

/** For comparing only: trimmed, single spaces, أ/إ/آ → ا, ة → ه, ى → ي, "ال" removed at each word's start. */
export function normalizeArabic(text: string): string {
  return text
    .trim()
    .replace(/\s+/g, " ")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .split(" ")
    .map((word) => (word.length > 3 && word.startsWith("ال") ? word.slice(2) : word))
    .join(" ");
}

/** Edits (insert, delete, replace) to turn one text into the other. */
export function levenshtein(a: string, b: string): number {
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    for (let j = 1; j <= b.length; j++) {
      current[j] = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    previous = current;
  }
  return previous[b.length];
}

/**
 * The official district the text most likely means: the same after normalizing, or at most 2 edits
 * away (only for names of 4 letters or more, so short names do not match by chance). Null if none.
 */
export function closestDistrict<T extends { name_ar?: string }>(text: string, districts: T[]): T | null {
  const wanted = normalizeArabic(text);
  let best: { district: T; distance: number } | null = null;
  for (const district of districts) {
    if (!district.name_ar) continue;
    const name = normalizeArabic(district.name_ar);
    const distance = name === wanted ? 0 : Math.min(name.length, wanted.length) >= 4 ? levenshtein(name, wanted) : Infinity;
    if (distance <= 2 && (!best || distance < best.distance)) best = { district, distance };
  }
  return best?.district ?? null;
}

/** The official district a typed text probably means, as the custom-districts card wants it (id for "merge"). */
export function sameAs(text: string, districts: { id: number; name_ar?: string }[]): { id: number; name: string } | undefined {
  const district = closestDistrict(text, districts);
  return district?.name_ar ? { id: district.id, name: district.name_ar } : undefined;
}
