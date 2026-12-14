import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * A white card on the light page (owner's design): 12px corners, a thin #E2E7ED line, no coloured
 * lines. `interactive`: lifts 2px and darkens its border on hover, for cards that are links.
 */
export function Card({
  interactive = false,
  className,
  children,
}: {
  interactive?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-xl border border-line bg-card",
        interactive && "transition-[translate,border-color,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:border-foreground/20 motion-reduce:hover:translate-y-0",
        className,
      )}
    >
      {children}
    </div>
  );
}
