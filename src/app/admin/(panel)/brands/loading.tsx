import { Skeleton } from "@/components/admin/ui/skeleton";

/** Boundary inside the brands segment, shaped like the list: header, then rows with a 44px logo. */
export default function BrandsLoading() {
  return (
    <div data-page="themed" className="mx-auto max-w-3xl space-y-5">
      <div className="flex items-center gap-4">
        <Skeleton className="size-10 rounded-lg" />
        <Skeleton className="h-8 w-40" />
      </div>
      <div className="overflow-hidden rounded-xl border border-line bg-card">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="flex items-center gap-3 border-t border-line px-4 py-2.5 first:border-t-0">
            <Skeleton className="size-11 rounded-[10px]" />
            <Skeleton className="h-4 flex-1" />
            <Skeleton className="h-4 w-16" />
          </div>
        ))}
      </div>
    </div>
  );
}
