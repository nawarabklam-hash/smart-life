import { Skeleton } from "@/components/admin/ui/skeleton";

/**
 * Suspense boundary for every panel page. Pages read the admin session (per request), so a client
 * navigation needs a boundary inside the page segment to stay instant (Cache Components).
 */
export default function PanelPageLoading() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-32 w-full" />
    </div>
  );
}
