import { ApiImage } from "@/components/ui/ApiImage";
import type { BrandSummary } from "@/lib/api/types";
import { cn } from "@/lib/utils";

/**
 * A brand in a circle (owner's home and brand specs): its logo fitted inside, or without one its
 * name's first letter, large. White with a thin line (dark: card colour). The caller sets the size
 * (`size-14`, `size-18`) and the letter size; the name itself is shown by the caller.
 */
export function BrandMark({ brand, sizes, className, letterClassName }: { brand: BrandSummary; sizes: string; className?: string; letterClassName?: string }) {
  return (
    <span className={cn("grid shrink-0 place-items-center overflow-hidden rounded-full border border-border bg-surface dark:bg-surface-card", className)}>
      {brand.logo ? (
        <ApiImage image={brand.logo} alt="" sizes={sizes} className="size-[70%] object-contain" />
      ) : (
        <span aria-hidden className={cn("font-bold text-fg-muted uppercase", letterClassName)}>
          {Array.from(brand.name.trim())[0] ?? ""}
        </span>
      )}
    </span>
  );
}
