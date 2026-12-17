"use client";

import { Dialog } from "@base-ui/react/dialog";
import { X } from "lucide-react";
import type { ReactNode } from "react";

/**
 * A dialog that covers the whole screen (Base UI Dialog): the product pictures viewer. Closes with
 * its close button or Escape; focus stays inside while it is open. Controlled by the caller.
 * `title` names it for screen readers only.
 */
export function FullscreenDialog({
  open,
  onOpenChange,
  title,
  closeLabel,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  closeLabel: string;
  children: ReactNode;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Popup className="fixed inset-0 z-50 flex flex-col bg-surface text-fg outline-none transition-opacity duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none">
          <Dialog.Title className="sr-only">{title}</Dialog.Title>
          <Dialog.Close
            aria-label={closeLabel}
            className="absolute end-3 top-[calc(0.75rem+env(safe-area-inset-top,0px))] z-20 grid size-11 place-items-center rounded-full bg-surface/90 text-fg shadow-sm hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-primary"
          >
            <X className="size-6" aria-hidden />
          </Dialog.Close>
          {children}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
