import { Skeleton } from "@/components/admin/ui/skeleton";

/** Boundary inside the staff segment, shaped like the page: a short list of accounts. */
export default function StaffLoading() {
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Skeleton className="h-8 w-32" />
      <Skeleton className="h-10 w-full" />
      {Array.from({ length: 3 }, (_, i) => (
        <Skeleton key={i} className="h-20 w-full" />
      ))}
    </div>
  );
}
