import { ApiImage } from "@/components/ui/ApiImage";
import type { BrandSummary } from "@/lib/api/types";
import { cn } from "@/lib/utils";

/**
 * A brand in a circle (owner's home and brand specs): its logo fitted inside, or without one its
 * name's first letter, large. White with a thin line (dark: card colour). The caller sets the size
 * (`size-14`, `size-18`) and the letter size; the name itself is shown by the caller.
 * `fallback="name"` (home's brand row): without a logo, the whole name inside instead of the letter,
 * 12px bold, centred, two lines at most with an ellipsis. It is then the brand's visible name, so the
 * caller does not repeat it under the circle.
 */
export function BrandMark({
  brand,
  sizes,
  className,
  letterClassName,
  fallback = "letter",
}: {
  brand: BrandSummary;
  sizes: string;
  className?: string;
  letterClassName?: string;
  fallback?: "letter" | "name";
}) {
  return (
    <span className={cn("grid shrink-0 place-items-center overflow-hidden rounded-full border border-border bg-surface dark:bg-surface-card", className)}>
      {brand.logo ? (
        <ApiImage image={brand.logo} alt="" sizes={sizes} className="size-[70%] object-contain" />
      ) : fallback === "name" ? (
        <span dir="auto" className="line-clamp-2 w-full px-2 text-center text-xs leading-tight font-bold wrap-anywhere text-fg">
          {brand.name}
        </span>
      ) : (
        <span aria-hidden className={cn("font-bold text-fg-muted uppercase", letterClassName)}>
          {Array.from(brand.name.trim())[0] ?? ""}
        </span>
      )}
    </span>
  );
}
