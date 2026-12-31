import type { ReactNode } from "react";
import { card } from "@/components/ui/card-styles";
import { cn } from "@/lib/utils";

/**
 * A numbered part of the checkout (owner's checkout spec): a blue circle with the number, then the
 * title. `id` is where the page scrolls when this part has something missing.
 */
export function Section({ id, number, title, children }: { id: string; number: number; title: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={cn(card, "scroll-mt-20 p-4 lg:scroll-mt-44 lg:p-5")}>
      <h2 id={`${id}-title`} className="mb-4 flex items-center gap-2.5 text-base font-bold">
        <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary text-sm text-on-primary" aria-hidden>
          {number}
        </span>
        {title}
      </h2>
      {children}
    </section>
  );
}
