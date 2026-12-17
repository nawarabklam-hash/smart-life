import type { ReactNode } from "react";

/** One block of an account page: a heading and its content, in a bordered card. */
export function SectionCard({ title, id, children }: { title: string; id?: string; children: ReactNode }) {
  const headingId = id ? `${id}-title` : undefined;
  return (
    <section aria-labelledby={headingId} className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
      <h2 id={headingId} className="text-lg font-bold text-fg">
        {title}
      </h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}
