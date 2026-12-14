"use client";

import { useState } from "react";
import { Printer } from "lucide-react";
import { ActionDialog } from "@/components/admin/ActionDialog";
import { Button } from "@/components/admin/ui/button";
import { Dialog } from "@/components/admin/ui/dialog";

/**
 * Opens the browser's print dialog for the current page. With `confirm` (a cancelled or fraud order,
 * owner's request) it asks first, so a slip for an order that must not go out is printed on purpose.
 */
export function PrintButton({ label, confirm }: { label: string; confirm?: { title: string; text: string; submit: string } }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button type="button" onClick={() => (confirm ? setOpen(true) : window.print())} className="h-11 gap-2 rounded-lg px-5 text-[0.9375rem]">
        <Printer className="size-4.5" aria-hidden />
        {label}
      </Button>
      {confirm ? (
        <Dialog open={open} onOpenChange={setOpen}>
          {open ? (
            <ActionDialog
              title={confirm.title}
              description={confirm.text}
              submitLabel={confirm.submit}
              destructive
              busy={false}
              error={undefined}
              onSubmit={() => {
                setOpen(false);
                // Let the dialog close before the print preview takes the page.
                window.setTimeout(() => window.print(), 150);
              }}
            />
          ) : null}
        </Dialog>
      ) : null}
    </>
  );
}
