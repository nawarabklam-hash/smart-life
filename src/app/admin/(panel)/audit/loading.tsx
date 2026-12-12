import { Skeleton } from "@/components/admin/ui/skeleton";

/** Boundary inside the audit segment: a filter or a page change keeps the panel shell, shaped like the log. */
export default function AuditLoading() {
  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <Skeleton className="h-8 w-40" />
      <Skeleton className="h-11 w-full" />
      <div className="space-y-3">
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} className="h-28 w-full" />
        ))}
      </div>
    </div>
  );
}
