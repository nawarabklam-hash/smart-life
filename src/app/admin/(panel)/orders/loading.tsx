import { Skeleton } from "@/components/admin/ui/skeleton";

/**
 * Boundary inside the orders segment: a new search, filter or page only changes the search params,
 * so the panel's loading.tsx (one segment up) does not cover it and the navigation would block
 * (Cache Components, instant navigation). Shaped like the list so nothing jumps.
 */
export default function OrdersLoading() {
  return (
    <div className="space-y-5">
      <div className="flex items-baseline justify-between">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-4 w-16" />
      </div>
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-11 w-full" />
      <div className="space-y-2">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-14 w-full" />
        ))}
      </div>
    </div>
  );
}
