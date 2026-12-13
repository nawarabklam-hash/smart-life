import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { tones, type Tone } from "./tones";

/**
 * An empty list or section (owner's design): a large icon in a circle of the section's soft tone,
 * a title, one sentence, and the action that fills it ("new coupon"). Never a bare "no data".
 */
export function EmptyState({
  icon: Icon,
  tone,
  title,
  text,
  action,
  className,
}: {
  icon: LucideIcon;
  tone: Tone;
  title: string;
  text?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center rounded-xl border border-dashed border-line bg-card px-6 py-12 text-center", className)}>
      <span className={cn("flex size-16 items-center justify-center rounded-full", tones[tone].soft)}>
        <Icon className="size-7" aria-hidden />
      </span>
      <p className="mt-4 text-base font-semibold">{title}</p>
      {text ? <p className="mt-1 max-w-sm text-sm/6 text-soft-foreground">{text}</p> : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
