"use client";

import { Printer } from "lucide-react";
import { Button } from "@/components/admin/ui/button";

/** Opens the browser's print dialog for the current page. */
export function PrintButton({ label }: { label: string }) {
  return (
    <Button type="button" onClick={() => window.print()} className="h-11 gap-2 rounded-lg px-5 text-[0.9375rem]">
      <Printer className="size-4.5" aria-hidden />
      {label}
    </Button>
  );
}
