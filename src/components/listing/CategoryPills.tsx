import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

type Pill = { id: number | string; label: string; href: string; active: boolean };

export function CategoryPills({ label, pills }: { label: string; pills: Pill[] }) {
  return (
    <nav aria-label={label} className="-mx-4 mt-3 lg:mx-0 lg:mt-1">
      {/* Side space on the first and last pill (Safari drops a scroll container's end padding). */}
      <ul className="flex gap-2 overflow-x-auto overscroll-x-contain py-1 [scrollbar-width:none] lg:flex-wrap lg:overflow-visible [&::-webkit-scrollbar]:hidden">
        {pills.map((pill) => (
          <li key={pill.id} className="shrink-0 first:ps-4 last:pe-4 lg:first:ps-0 lg:last:pe-0">
            <Link
              href={pill.href}
              aria-current={pill.active ? "page" : undefined}
              className={cn(
                "inline-flex h-8.5 items-center whitespace-nowrap rounded-full px-3.5 text-[13px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                pill.active
                  ? "bg-brand-soft font-bold text-primary-on-soft ring-[1.5px] ring-primary ring-inset"
                  : "border border-control-border bg-surface text-fg hover:bg-surface-muted",
              )}
            >
              {pill.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
