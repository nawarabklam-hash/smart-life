import { TableSkeleton } from "@/components/admin/DataTable";
import { Skeleton } from "@/components/admin/ui/skeleton";

/** Boundary inside the customers segment: a search or a page change keeps the panel shell, shaped like the list. */
export default function CustomersLoading() {
  return (
    <div data-page="themed" className="space-y-5">
      <div className="flex items-center gap-4">
        <Skeleton className="size-10 rounded-lg" />
        <Skeleton className="h-8 w-40" />
      </div>
      <Skeleton className="h-10 w-full" />
      <TableSkeleton rows={8} />
    </div>
  );
}
