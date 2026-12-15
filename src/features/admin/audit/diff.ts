/*
 * A line-by-line difference of two texts, for "show the difference" on long fields (descriptions,
 * page contents). Rich text is read as its lines. Pure, no React.
 */

export type DiffLine = { kind: "same" | "added" | "removed"; text: string };

/** HTML (the editor's) to plain lines: block ends and <br> break lines, tags go, entities decode. */
export function textLines(value: unknown): string[] {
  if (value === null || value === undefined) return [];
  const text = typeof value === "string" ? value : JSON.stringify(value);
  return text
    .replace(/<\s*br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|h[1-6]|li|blockquote|tr)>/gi, "\n")
    .replace(/<li[^>]*>/gi, "• ")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line !== "");
}

/** The longest common subsequence of lines, walked back into kept, removed and added lines. */
export function lineDiff(before: string[], after: string[]): DiffLine[] {
  const rows = before.length;
  const cols = after.length;
  const table: number[][] = Array.from({ length: rows + 1 }, () => new Array<number>(cols + 1).fill(0));
  for (let i = rows - 1; i >= 0; i--) {
    for (let j = cols - 1; j >= 0; j--) {
      table[i][j] = before[i] === after[j] ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1]);
    }
  }
  const lines: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < rows && j < cols) {
    if (before[i] === after[j]) {
      lines.push({ kind: "same", text: before[i] });
      i++;
      j++;
    } else if (table[i + 1][j] >= table[i][j + 1]) {
      lines.push({ kind: "removed", text: before[i] });
      i++;
    } else {
      lines.push({ kind: "added", text: after[j] });
      j++;
    }
  }
  while (i < rows) lines.push({ kind: "removed", text: before[i++] });
  while (j < cols) lines.push({ kind: "added", text: after[j++] });
  return lines;
}
