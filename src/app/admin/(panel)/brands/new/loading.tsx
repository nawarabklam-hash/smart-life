import { Skeleton } from "@/components/admin/ui/skeleton";

/** Boundary inside the new-brand segment, shaped like the form. */
export default function NewBrandLoading() {
  return (
    <div data-page="themed" className="mx-auto max-w-3xl space-y-5">
      <Skeleton className="h-4 w-24" />
      <div className="flex items-center gap-4">
        <Skeleton className="size-10 rounded-lg" />
        <Skeleton className="h-8 w-48" />
      </div>
      {Array.from({ length: 3 }, (_, i) => (
        <Skeleton key={i} className="h-36 w-full rounded-xl" />
      ))}
    </div>
  );
}
