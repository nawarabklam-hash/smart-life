import { cn } from "@/lib/utils";

/**
 * A value's colour as a small circle. The colour comes from API data (`color_hex`), the one case
 * where an inline style is allowed. The ring keeps white and very light colours visible.
 */
export function Swatch({ color, className }: { color: string | null | undefined; className?: string }) {
  if (!color) return null;
  return (
    <span
      aria-hidden
      className={cn("inline-block size-4 shrink-0 rounded-full ring-1 ring-foreground/20", className)}
      style={{ backgroundColor: color }}
    />
  );
}
