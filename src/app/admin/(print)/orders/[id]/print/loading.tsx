import { Skeleton } from "@/components/admin/ui/skeleton";

/** Boundary inside the print segment (the id changes per order), shaped like the A5 sheet. */
export default function OrderPrintLoading() {
  return (
    <div className="min-h-dvh bg-muted/60 px-4 py-6">
      <div className="mx-auto max-w-[148mm] space-y-4">
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-[160mm] w-full rounded-xl" />
      </div>
    </div>
  );
}
