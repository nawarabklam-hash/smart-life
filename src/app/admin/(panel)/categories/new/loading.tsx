import { Skeleton } from "@/components/admin/ui/skeleton";

/** Boundary inside the new-category segment, shaped like the form. */
export default function NewCategoryLoading() {
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="h-8 w-48" />
      {Array.from({ length: 3 }, (_, i) => (
        <Skeleton key={i} className="h-36 w-full" />
      ))}
    </div>
  );
}
