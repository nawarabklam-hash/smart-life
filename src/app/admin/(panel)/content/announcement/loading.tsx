import { Skeleton } from "@/components/admin/ui/skeleton";

/** Shaped like the page: its head, the preview, then the groups. */
export default function AnnouncementLoading() {
  return (
    <div data-page="themed" className="mx-auto max-w-3xl space-y-5">
      <Skeleton className="h-18 w-full rounded-[14px]" />
      <Skeleton className="h-36 w-full rounded-xl" />
      <Skeleton className="h-64 w-full rounded-xl" />
      <Skeleton className="h-48 w-full rounded-xl" />
    </div>
  );
}
