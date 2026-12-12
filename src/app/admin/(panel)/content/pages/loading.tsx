import { Skeleton } from "@/components/admin/ui/skeleton";

/** Boundary inside the pages segment, shaped like the list of four. */
export default function PagesLoading() {
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Skeleton className="h-8 w-40" />
      <Skeleton className="h-64 w-full rounded-xl" />
    </div>
  );
}
