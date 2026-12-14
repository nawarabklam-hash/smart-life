import { Skeleton } from "@/components/admin/ui/skeleton";

/** Boundary inside the coupon segment, shaped like the page: the form, and the usages beside it on wide screens. */
export default function CouponLoading() {
  return (
    <div data-page="themed" className="space-y-5">
      <Skeleton className="h-4 w-24" />
      <div className="flex items-center gap-4">
        <Skeleton className="size-10 rounded-lg" />
        <Skeleton className="h-8 w-48" />
      </div>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-4">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-36 w-full rounded-xl" />
          ))}
        </div>
        <Skeleton className="hidden h-64 w-full rounded-xl lg:block" />
      </div>
    </div>
  );
}
