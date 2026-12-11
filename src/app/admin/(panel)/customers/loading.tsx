import { Skeleton } from "@/components/admin/ui/skeleton";

/** Boundary inside the customers segment: a search or a page change keeps the panel shell, shaped like the list. */
export default function CustomersLoading() {
  return (
    <div className="space-y-5">
      <Skeleton className="h-8 w-32" />
      <Skeleton className="h-10 w-full" />
      <div className="space-y-2">
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} className="h-16 w-full" />
        ))}
      </div>
    </div>
  );
}
