import { cn } from "@/lib/utils";
import type { Tone } from "./tones";
import { tones } from "./tones";

const palette: Tone[] = ["orders", "catalog", "people", "marketing", "store", "admin", "home"];

/** The same name always gets the same colour (a small string hash), so a list stays stable. */
function toneOf(name: string): Tone {
  let hash = 0;
  for (const char of name) hash = (hash * 31 + (char.codePointAt(0) ?? 0)) >>> 0;
  return palette[hash % palette.length] ?? "orders";
}

/** A name's first letter in a coloured circle, for rows without a picture (owner's design). */
export function InitialAvatar({ name, className }: { name: string; className?: string }) {
  const letter = [...name.trim()][0] ?? "?";
  return (
    <span
      aria-hidden
      className={cn("flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold", tones[toneOf(name)].soft, className)}
    >
      {letter}
    </span>
  );
}
