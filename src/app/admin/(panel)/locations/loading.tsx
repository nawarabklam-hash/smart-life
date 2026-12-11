import { Skeleton } from "@/components/admin/ui/skeleton";

/** Boundary inside the locations segment, shaped like the page: governorates beside the typed districts. */
export default function LocationsLoading() {
  return (
    <div className="space-y-5">
      <Skeleton className="h-8 w-32" />
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="space-y-2">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-14 w-full" />
          ))}
        </div>
        <Skeleton className="hidden h-64 w-full lg:block" />
      </div>
    </div>
  );
}
