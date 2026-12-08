import { cn } from "cn";

/**
 * Store name as text, until the logo SVG arrives (then this renders the SVG instead).
 * "Life" uses the primary blue, not the brand blue: brand blue is never text (CLAUDE.md, Design).
 * `onBrand`: white on a brand-blue fill (a logotype, exempt from WCAG contrast).
 */
export function Wordmark({ className, onBrand = false }: { className?: string; onBrand?: boolean }) {
  return (
    <span dir="ltr" className={cn("inline-block font-bold leading-none", className)}>
      <span className={onBrand ? "text-brand-foreground" : "text-foreground"}>Smart </span>
      <span className={onBrand ? "text-brand-foreground/80" : "text-primary"}>Life</span>
    </span>
  );
}
