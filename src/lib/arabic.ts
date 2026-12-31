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
