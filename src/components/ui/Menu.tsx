"use client";

import { Menu as BaseMenu } from "@base-ui/react/menu";
import type { ComponentProps, ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

/**
 * A dropdown menu under a button (Base UI Menu): opens on click, arrow keys move between items,
 * Escape or a click outside closes it. Aligned to the button's end, in both directions.
 */
export function Menu({
  trigger,
  triggerClassName,
  triggerLabel,
  popupClassName,
  children,
}: {
  trigger: ReactNode;
  triggerClassName?: string;
  /** Accessible name of the trigger when its content is an icon. */
  triggerLabel?: string;
  /** Extra classes for the menu panel (its width, radius, height), merged over the defaults. */
  popupClassName?: string;
  children: ReactNode;
}) {
  return (
    <BaseMenu.Root>
      <BaseMenu.Trigger className={triggerClassName} aria-label={triggerLabel}>
        {trigger}
      </BaseMenu.Trigger>
      <BaseMenu.Portal>
        <BaseMenu.Positioner side="bottom" align="end" sideOffset={8} className="z-50">
          <BaseMenu.Popup
            className={cn(
              "min-w-64 max-w-80 origin-(--transform-origin) rounded-2xl border border-border bg-surface p-2 text-fg shadow-xl outline-none transition-[opacity,scale] duration-150 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 motion-reduce:transition-none",
              popupClassName,
            )}
          >
            {children}
          </BaseMenu.Popup>
        </BaseMenu.Positioner>
      </BaseMenu.Portal>
    </BaseMenu.Root>
  );
}

const item =
  "flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-xl px-3 text-start text-sm font-semibold outline-none select-none data-highlighted:bg-surface-muted";

export function MenuItem({ className, ...props }: ComponentProps<typeof BaseMenu.Item>) {
  return <BaseMenu.Item className={cn(item, className)} {...props} />;
}

/**
 * A menu item that opens a store page (language-aware Link). The menu closes on click: the store's
 * header stays on screen across pages, so an open menu would otherwise stay open on the new page.
 */
export function MenuLinkItem({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
  return (
    <BaseMenu.LinkItem closeOnClick className={cn(item, className)} render={<Link href={href} />}>
      {children}
    </BaseMenu.LinkItem>
  );
}

export function MenuSeparator() {
  return <BaseMenu.Separator className="my-1.5 h-px bg-border" />;
}
