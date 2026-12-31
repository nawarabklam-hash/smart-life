import { ChevronLeft } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * The round arrow that moves a sideways row or the banners on desktop (owner, 2026-12-31). Under the
 * mouse it turns blue and grows while its arrow slides the way it goes; a press squeezes it. With nothing
 * past it, it fades away. No movement for "reduce motion".
 */
export function RowArrow({ to, label, hidden, onClick }: { to: "previous" | "next"; label: string; hidden: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      tabIndex={hidden ? -1 : undefined}
      className={cn(
        "group/arrow pointer-events-auto grid size-11 place-items-center rounded-full border border-border bg-surface text-primary-on-soft shadow-float transition-all duration-200 ease-out hover:scale-112 hover:border-primary hover:bg-primary hover:text-on-primary active:scale-92 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:scale-100! motion-reduce:transition-none dark:bg-surface-card",
        hidden && "invisible scale-50 opacity-0",
      )}
    >
      {/* Points left; turned around when the way it goes is to the right. */}
      <span className={to === "next" ? "ltr:rotate-180" : "rtl:rotate-180"}>
        <ChevronLeft className="size-5.5 transition-transform duration-200 ease-out group-hover/arrow:-translate-x-1 motion-reduce:transform-none" aria-hidden />
      </span>
    </button>
  );
}
