"use client";

import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import type { ReactNode } from "react";

/**
 * A centred dialog over the page (Base UI Dialog): confirmations such as "Cancel the order". Focus
 * stays inside while it is open; Escape or a tap outside closes it. Controlled by the caller, which
 * puts its own buttons in `children`. `finalFocus`: where the focus goes on closing (`true`: where it was).
 */
export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  finalFocus,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: ReactNode;
  finalFocus?: () => HTMLElement | true;
  children: ReactNode;
}) {
  return (
    <BaseDialog.Root open={open} onOpenChange={onOpenChange}>
      <BaseDialog.Portal>
        <BaseDialog.Backdrop className="fixed inset-0 z-50 min-h-dvh bg-black/40 transition-opacity duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none" />
        <BaseDialog.Viewport className="fixed inset-0 z-50 grid place-items-center overflow-y-auto p-4">
          <BaseDialog.Popup finalFocus={finalFocus} className="w-full max-w-md rounded-2xl bg-surface p-5 text-fg shadow-xl outline-none transition-[opacity,scale] duration-200 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 motion-reduce:transition-none">
            <BaseDialog.Title className="text-lg font-bold">{title}</BaseDialog.Title>
            {description ? <BaseDialog.Description className="mt-1.5 text-sm text-fg-muted">{description}</BaseDialog.Description> : null}
            <div className="mt-4">{children}</div>
          </BaseDialog.Popup>
        </BaseDialog.Viewport>
      </BaseDialog.Portal>
    </BaseDialog.Root>
  );
}
