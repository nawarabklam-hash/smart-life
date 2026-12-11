import { Skeleton } from "@/components/admin/ui/skeleton";

/** Boundary inside the settings segment, shaped like the page: one card per group. */
export default function SettingsLoading() {
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Skeleton className="h-8 w-32" />
      <Skeleton className="h-9 w-80 max-w-full" />
      {Array.from({ length: 3 }, (_, i) => (
        <Skeleton key={i} className="h-64 w-full" />
      ))}
    </div>
  );
}
