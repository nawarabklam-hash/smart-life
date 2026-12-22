"use client";

import { Popover as BasePopover } from "@base-ui/react/popover";
import { X } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * A small panel under a button (Base UI Popover): opens on click, focus moves inside, Escape or a
 * click outside closes it and focus returns to the button. Aligned to the button's start, in both
 * directions. Controlled: the caller owns `open` (a filter applies its choice when it closes).
 * The panel shows its title and an × at the top that closes it.
 */
export function Popover({
  open,
  onOpenChange,
  trigger,
  triggerClassName,
  popupClassName,
  label,
  closeLabel,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trigger: ReactNode;
  triggerClassName?: string;
  /** Extra classes for the panel (its width). */
  popupClassName?: string;
  /** The panel's title, shown at its top. */
  label: string;
  /** The × button's accessible name. */
  closeLabel: string;
  children: ReactNode;
}) {
  return (
    <BasePopover.Root open={open} onOpenChange={onOpenChange}>
      <BasePopover.Trigger className={triggerClassName}>{trigger}</BasePopover.Trigger>
      <BasePopover.Portal>
        <BasePopover.Positioner side="bottom" align="start" sideOffset={8} className="z-50">
          <BasePopover.Popup
            className={cn("w-70 origin-(--transform-origin) rounded-media border border-border bg-surface text-fg shadow-lg outline-none transition-[opacity,scale] duration-150 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 motion-reduce:transition-none", popupClassName)}
          >
            <div className="flex items-center justify-between gap-3 ps-4 pe-2 pt-2">
              <BasePopover.Title className="text-sm font-bold">{label}</BasePopover.Title>
              <BasePopover.Close
                aria-label={closeLabel}
                className="grid size-9 place-items-center rounded-full text-fg-muted hover:bg-surface-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-primary"
              >
                <X className="size-4.5" aria-hidden />
              </BasePopover.Close>
            </div>
            {children}
          </BasePopover.Popup>
        </BasePopover.Positioner>
      </BasePopover.Portal>
    </BasePopover.Root>
  );
}
