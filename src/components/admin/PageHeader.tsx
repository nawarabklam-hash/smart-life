import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { tones, type Tone } from "./tones";

/**
 * The top of every admin page (owner's design): a 40px icon square in the section's tone, the title
 * with a short description under it, and the page's main actions at the end (left in RTL). `back`
 * (a BackLink) sits above the title on detail pages.
 */
export function PageHeader({
  icon: Icon,
  tone,
  title,
  description,
  actions,
  back,
  meta,
}: {
  /** The section icon square; left out for a title alone (the home page). */
  icon?: LucideIcon;
  tone?: Tone;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  back?: ReactNode;
  /** Small things next to the title: a count, a status badge. */
  meta?: ReactNode;
}) {
  return (
    <header className="space-y-3">
      {back}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        {Icon && tone ? (
          <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-lg", tones[tone].soft)}>
            <Icon className="size-5" aria-hidden />
          </span>
        ) : null}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h1 className="min-w-0 text-[1.625rem]/[1.3] font-bold break-words">{title}</h1>
            {meta}
          </div>
          {description ? <p className="mt-1 text-sm text-soft-foreground">{description}</p> : null}
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
    </header>
  );
}
