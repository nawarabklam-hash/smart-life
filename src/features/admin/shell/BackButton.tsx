"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/admin/ui/button";

/** "Go back": the previous page in the browser's history, or the dashboard when there is none. */
export function BackButton({ label }: { label: string }) {
  const router = useRouter();
  return (
    <Button
      type="button"
      variant="outline"
      className="h-11 rounded-lg px-5"
      onClick={() => (window.history.length > 1 ? router.back() : router.push("/admin"))}
    >
      {label}
    </Button>
  );
}
