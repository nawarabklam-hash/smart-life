import type { ReactNode } from "react";
import { card } from "@/components/ui/card-styles";

/** One block of an account page: a heading and its content, in a bordered card. */
export function SectionCard({ title, id, children }: { title: string; id?: string; children: ReactNode }) {
  const headingId = id ? `${id}-title` : undefined;
  return (
    <section aria-labelledby={headingId} className={`${card} p-5 sm:p-6`}>
      <h2 id={headingId} className="text-lg font-bold text-fg">
        {title}
      </h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}
