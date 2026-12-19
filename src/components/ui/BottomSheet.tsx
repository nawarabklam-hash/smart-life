"use client";

import { Drawer } from "@base-ui/react/drawer";
import { X } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * A panel that slides up from the bottom (Base UI Drawer). Closes with its close button, by
 * swiping down, by tapping outside, or with Escape. Controlled: the caller owns `open`, so it can
 * close the sheet when a link inside is followed.
 * `tall`: nearly the whole screen (the filters). `footer`: stays at the bottom while the rest scrolls.
 */
export function BottomSheet({
  open,
  onOpenChange,
  trigger,
  triggerClassName,
  triggerLabel,
  title,
  closeLabel,
  tall = false,
  footer,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trigger: ReactNode;
  triggerClassName?: string;
  /** Accessible name of the trigger when its content is an icon. */
  triggerLabel?: string;
  title: string;
  closeLabel: string;
  tall?: boolean;
  footer?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange}>
      <Drawer.Trigger className={triggerClassName} aria-label={triggerLabel}>
        {trigger}
      </Drawer.Trigger>
      <Drawer.Portal>
        <Drawer.Backdrop className="fixed inset-0 z-50 min-h-dvh bg-black/40 opacity-[calc(1-var(--drawer-swipe-progress))] transition-opacity duration-300 data-ending-style:opacity-0 data-starting-style:opacity-0 data-swiping:duration-0 motion-reduce:transition-none" />
        <Drawer.Viewport className="fixed inset-0 z-50 flex items-end justify-center">
          <Drawer.Popup
            className={cn(
              "flex w-full max-w-lg flex-col rounded-t-2xl bg-surface text-fg shadow-xl outline-none [transform:translateY(var(--drawer-swipe-movement-y))] transition-transform duration-300 ease-out data-ending-style:[transform:translateY(100%)] data-starting-style:[transform:translateY(100%)] data-swiping:select-none motion-reduce:transition-none",
              tall ? "h-[92dvh]" : "max-h-[85dvh]",
            )}
          >
            <div className="mx-auto mt-3 mb-3 h-1 w-10 shrink-0 rounded-full bg-border" aria-hidden />
            <Drawer.Content
              className={cn(
                "flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-5",
                !footer && "pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))]",
              )}
            >
              <div className="mb-4 flex items-center justify-between gap-3">
                <Drawer.Title className="text-lg font-semibold">{title}</Drawer.Title>
                <Drawer.Close
                  className="grid size-11 place-items-center rounded-full text-fg-muted hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-primary"
                  aria-label={closeLabel}
                >
                  <X className="size-5" aria-hidden />
                </Drawer.Close>
              </div>
              {children}
            </Drawer.Content>
            {footer ? (
              <div className="shrink-0 border-t border-border px-5 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))]">{footer}</div>
            ) : null}
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
