import { cn } from "cn";

/**
 * Store name as text, until the logo SVG arrives (then this renders the SVG instead).
 * "Life" uses the primary blue, not the brand blue: brand blue is never text (CLAUDE.md, Design).
 * `onBrand`: on a brand-blue fill, "Smart" is dark and "Life" white (a logotype, exempt from WCAG contrast).
 */
export function Wordmark({ className, onBrand = false }: { className?: string; onBrand?: boolean }) {
  return (
    <span dir="ltr" className={cn("inline-block font-bold leading-none", className)}>
      <span className={onBrand ? "text-brand-foreground" : "text-foreground"}>Smart </span>
      <span className={onBrand ? "text-primary-foreground" : "text-primary"}>Life</span>
    </span>
  );
}
