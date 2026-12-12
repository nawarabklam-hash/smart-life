import { Skeleton } from "@/components/admin/ui/skeleton";

/** Boundary inside the password segment, shaped like the page: a title and a short form. */
export default function PasswordLoading() {
  return (
    <div className="mx-auto max-w-lg space-y-5">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-80 w-full" />
    </div>
  );
}
