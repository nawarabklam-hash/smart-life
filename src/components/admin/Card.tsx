import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { tones, type Tone } from "./tones";

/**
 * A white card on the light page (owner's design): 12px corners, a thin line. `tone` adds the
 * section's 3px line on top (never a coloured side line). `interactive`: lifts 2px and darkens its
 * border on hover, for cards that are links.
 */
export function Card({
  tone,
  interactive = false,
  className,
  children,
}: {
  tone?: Tone;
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
      {tone ? <span aria-hidden className={cn("absolute inset-x-0 top-0 h-[3px]", tones[tone].line)} /> : null}
      {children}
    </div>
  );
}
