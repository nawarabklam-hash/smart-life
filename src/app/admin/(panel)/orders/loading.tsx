import { TableSkeleton } from "@/components/admin/DataTable";
import { Skeleton } from "@/components/admin/ui/skeleton";

/**
 * Boundary inside the orders segment: a new search, filter or page only changes the search params,
 * so the panel's loading.tsx (one segment up) does not cover it and the navigation would block
 * (Cache Components, instant navigation). Shaped like the page, with pulsing rows.
 */
export default function OrdersLoading() {
  return (
    <div data-page="themed" className="space-y-5">
      <div className="flex items-center gap-4">
        <Skeleton className="size-10 rounded-lg" />
        <Skeleton className="h-8 w-40" />
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-24 rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-11 w-full" />
      <TableSkeleton rows={8} />
    </div>
  );
}
