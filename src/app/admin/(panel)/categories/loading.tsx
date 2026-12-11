import { Skeleton } from "@/components/admin/ui/skeleton";

/** Boundary inside the categories segment, shaped like the tree. */
export default function CategoriesLoading() {
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Skeleton className="h-8 w-40" />
      {Array.from({ length: 3 }, (_, i) => (
        <Skeleton key={i} className="h-28 w-full rounded-xl" />
      ))}
    </div>
  );
}
