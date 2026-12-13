import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { tones, type Tone } from "./tones";

/** A small rounded label in a tone (status, type). Text always passes 4.5:1 on its background. */
export function Badge({ tone, dot = false, className, children }: { tone: Tone; dot?: boolean; className?: string; children: ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-xs/none font-semibold whitespace-nowrap",
        tones[tone].badge,
        className,
      )}
    >
      {dot ? <span aria-hidden className={cn("size-1.5 rounded-full", tones[tone].dot)} /> : null}
      {children}
    </span>
  );
}
