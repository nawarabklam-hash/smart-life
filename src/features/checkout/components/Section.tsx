import type { ReactNode } from "react";

/**
 * A numbered part of the checkout (owner's checkout spec): a blue circle with the number, then the
 * title. `id` is where the page scrolls when this part has something missing.
 */
export function Section({ id, number, title, children }: { id: string; number: number; title: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-20 rounded-2xl border border-border bg-surface p-4 lg:scroll-mt-38 lg:p-5">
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
