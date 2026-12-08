import { cn } from "cn";

/**
 * Store name as text, until the logo SVG arrives (then this renders the SVG instead).
 * "Life" uses the primary blue, not the brand blue: brand blue is never text (CLAUDE.md, Design).
 */
export function Wordmark({ className, inverted = false }: { className?: string; inverted?: boolean }) {
  return (
    <span dir="ltr" className={cn("inline-block font-bold leading-none", className)}>
      <span className={inverted ? "text-primary-foreground" : "text-foreground"}>Smart </span>
      <span className={inverted ? "text-primary-foreground/80" : "text-primary"}>Life</span>
    </span>
  );
}
