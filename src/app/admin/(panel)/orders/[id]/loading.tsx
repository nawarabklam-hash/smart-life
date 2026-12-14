import { Skeleton } from "@/components/admin/ui/skeleton";

/** Boundary inside the order segment, shaped like the page (instant navigation from the list). */
export default function OrderLoading() {
  return (
    <div data-page="themed" className="space-y-5">
      <Skeleton className="h-4 w-24" />
      <div className="flex items-center gap-4">
        <Skeleton className="size-10 rounded-lg" />
        <div className="space-y-2">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-64" />
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-4">
          <Skeleton className="h-64 w-full rounded-xl border border-line bg-card" />
          <Skeleton className="h-32 w-full rounded-xl border border-line bg-card" />
        </div>
        <div className="hidden space-y-4 lg:block">
          <Skeleton className="h-48 w-full rounded-xl border border-line bg-card" />
          <Skeleton className="h-48 w-full rounded-xl border border-line bg-card" />
        </div>
      </div>
    </div>
  );
}
