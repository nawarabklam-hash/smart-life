"use client";

import type { ComponentProps } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Input } from "@/components/admin/ui/input";
import { cn } from "@/lib/utils";

/**
 * A password field with a show / hide toggle, for the admin password forms. Passwords are typed
 * left to right, so the wrapper is LTR and the toggle sits at its end. One `shown` state can drive
 * every field of a form, so "show" reveals them all.
 */
export function PasswordInput({
  shown,
  onToggle,
  showLabel,
  hideLabel,
  className,
  ...props
}: Omit<ComponentProps<typeof Input>, "type" | "dir"> & {
  shown: boolean;
  onToggle: () => void;
  showLabel: string;
  hideLabel: string;
}) {
  return (
    <div className="relative" dir="ltr">
      <Input type={shown ? "text" : "password"} dir="ltr" className={cn("h-11 px-3 pe-11 text-base md:text-base", className)} {...props} />
      <button
        type="button"
        onClick={onToggle}
        aria-label={shown ? hideLabel : showLabel}
        aria-pressed={shown}
        className="absolute inset-y-0 end-0 flex w-11 items-center justify-center rounded-e-lg text-muted-foreground transition-colors duration-300 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        {shown ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
      </button>
    </div>
  );
}
