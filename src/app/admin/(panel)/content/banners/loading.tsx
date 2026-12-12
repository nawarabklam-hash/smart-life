import { Skeleton } from "@/components/admin/ui/skeleton";

/** Boundary inside the banners segment, shaped like the list. */
export default function BannersLoading() {
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Skeleton className="h-8 w-40" />
      {Array.from({ length: 3 }, (_, i) => (
        <Skeleton key={i} className="h-20 w-full rounded-xl" />
      ))}
    </div>
  );
}
