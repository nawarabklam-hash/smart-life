import { Skeleton } from "@/components/admin/ui/skeleton";

/** Boundary inside the coupon segment, shaped like the page: the form, and the usages beside it on wide screens. */
export default function CouponLoading() {
  return (
    <div className="space-y-5">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="h-8 w-48" />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-4">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-36 w-full" />
          ))}
        </div>
        <Skeleton className="hidden h-64 w-full lg:block" />
      </div>
    </div>
  );
}
