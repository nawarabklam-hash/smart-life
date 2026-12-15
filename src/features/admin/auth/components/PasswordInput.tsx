"use client";

import { useState, type ComponentProps, type KeyboardEvent } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Input } from "@/components/admin/ui/input";
import { cn } from "@/lib/utils";

/**
 * A password field with a show / hide toggle, for the admin password forms. Passwords are typed
 * left to right, so the wrapper is LTR and the toggle sits at its end. One `shown` state can drive
 * every field of a form, so "show" reveals them all. With `capsLabel`, a small warning shows under
 * the field while it has focus and Caps Lock is on.
 */
export function PasswordInput({
  shown,
  onToggle,
  showLabel,
  hideLabel,
  capsLabel,
  className,
  onKeyDown,
  onKeyUp,
  onBlur,
  ...props
}: Omit<ComponentProps<typeof Input>, "type" | "dir"> & {
  shown: boolean;
  onToggle: () => void;
  showLabel: string;
  hideLabel: string;
  capsLabel?: string;
}) {
  const [caps, setCaps] = useState(false);
  const readCaps = (event: KeyboardEvent<HTMLInputElement>) => setCaps(event.getModifierState("CapsLock"));

  return (
    <div className="grid gap-1">
      <div className="relative" dir="ltr">
        <Input
          type={shown ? "text" : "password"}
          dir="ltr"
          className={cn("h-11 px-3 pe-11 text-base md:text-base", className)}
          onKeyDown={(event) => {
            readCaps(event);
            onKeyDown?.(event);
          }}
          onKeyUp={(event) => {
            readCaps(event);
            onKeyUp?.(event);
          }}
          onBlur={(event) => {
            setCaps(false);
            onBlur?.(event);
          }}
          {...props}
        />
        <button
          type="button"
          onClick={onToggle}
          aria-label={shown ? hideLabel : showLabel}
          aria-pressed={shown}
          className="absolute inset-y-0 end-0 flex w-11 items-center justify-center rounded-e-lg text-muted-foreground transition-colors duration-300 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          {shown ? <EyeOff className="size-5" aria-hidden /> : <Eye className="size-5" aria-hidden />}
        </button>
      </div>
      {capsLabel && caps ? (
        <p role="status" className="text-[0.6875rem] font-medium text-warning">
          {capsLabel}
        </p>
      ) : null}
    </div>
  );
}
