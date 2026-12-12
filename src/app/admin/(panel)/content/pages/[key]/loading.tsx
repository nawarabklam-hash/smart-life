import { Skeleton } from "@/components/admin/ui/skeleton";

/** Boundary inside the page segment, shaped like the form with its editor. */
export default function PageLoading() {
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-96 w-full" />
    </div>
  );
}
