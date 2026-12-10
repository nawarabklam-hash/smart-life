import { Skeleton } from "@/components/admin/ui/skeleton";

/** Boundary inside the new-coupon segment, shaped like the form. */
export default function NewCouponLoading() {
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="h-8 w-40" />
      {Array.from({ length: 4 }, (_, i) => (
        <Skeleton key={i} className="h-36 w-full" />
      ))}
    </div>
  );
}
