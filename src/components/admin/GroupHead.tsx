import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * The head of a form group or a card (owner, 2026-12-14: "forms are too white"): a light strip in
 * the open section's tint across the top of the card, a small white square with the group's icon in
 * the section colour, the title in the section's dark colour, an optional hint, and anything else at
 * the end (`side`: a switch, a count, tabs). The fields below stay on white, so they read as before.
 *
 * It bleeds over the card's own padding: put it first in a card padded `p-4 sm:p-5`.
 * Not a client component, so a server screen can pass the icon.
 */
export function GroupHead({
  icon: Icon,
  title,
  hint,
  side,
  id,
  className,
}: {
  icon?: LucideIcon;
  title: ReactNode;
  hint?: ReactNode;
  side?: ReactNode;
  /** The title's id, for the card's aria-labelledby. */
  id?: string;
  className?: string;
}) {
  return (
    <div className={cn(groupHeadClass, className)}>
      {Icon ? <GroupIcon icon={Icon} /> : null}
      <div className="min-w-0 flex-1">
        <h2 id={id} className="text-[0.9375rem]/6 font-semibold text-sec-title">
          {title}
        </h2>
        {hint ? <p className="text-[0.8125rem] text-sec-text">{hint}</p> : null}
      </div>
      {side}
    </div>
  );
}

/** The strip itself, for a head that is not a GroupHead (a folded group's <summary>). */
export const groupHeadClass =
  "-mx-4 -mt-4 mb-1 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-t-xl border-b border-line bg-sec-tint/60 px-4 py-3 sm:-mx-5 sm:-mt-5 sm:px-5";

/** The group's icon: a small white square, the icon in the section colour. */
export function GroupIcon({ icon: Icon }: { icon: LucideIcon }) {
  return (
    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-card text-sec-solid ring-1 ring-sec-solid/15">
      <Icon className="size-4.5" aria-hidden />
    </span>
  );
}

/** A folded group (<details>, e.g. SEO): the same card, its <summary> on the same strip. */
export const foldClass = "group overflow-hidden rounded-xl border border-line bg-card";
export const foldSummaryClass =
  "flex min-h-14 cursor-pointer list-none items-center gap-3 bg-sec-tint/60 px-4 py-3 text-[0.9375rem] font-semibold text-sec-title select-none transition-colors duration-200 hover:bg-sec-tint group-open:border-b group-open:border-line sm:px-5 [&::-webkit-details-marker]:hidden";
/** The fields under an open summary. */
export const foldBodyClass = "grid gap-4 p-4 sm:p-5";
