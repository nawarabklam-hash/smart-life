import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Card } from "@/components/admin/Card";
import { cn } from "@/lib/utils";

/**
 * A titled white card of the order page (owner's design): a small icon square in the orders' blue,
 * the title, and an optional thing at the end of the title row (a count, a link).
 * Shared by the server sections and the client receipts section.
 */
export function Section({
  title,
  icon: Icon,
  end,
  children,
  className,
}: {
  title: string;
  icon: LucideIcon;
  end?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Card className={cn("p-4 sm:p-5", className)}>
      <section>
        <h2 className="mb-4 flex items-center gap-2.5 text-base/[1.3] font-semibold">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand-ink">
            <Icon className="size-4.5" aria-hidden />
          </span>
          <span className="flex-1">{title}</span>
          {end}
        </h2>
        {children}
      </section>
    </Card>
  );
}
