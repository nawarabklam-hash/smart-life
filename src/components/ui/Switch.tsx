"use client";

import { Switch as BaseSwitch } from "@base-ui/react/switch";
import { useId } from "react";

/** An on/off switch with its label on the start side, the whole row tappable (Base UI Switch). */
export function Switch({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  const id = useId();
  return (
    <div className="flex min-h-11 items-center justify-between gap-4">
      <label htmlFor={id} className="flex-1 cursor-pointer text-sm font-semibold">
        {label}
      </label>
      <BaseSwitch.Root
        id={id}
        checked={checked}
        onCheckedChange={onChange}
        className="flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full bg-control-border p-0.5 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary data-checked:bg-primary motion-reduce:transition-none"
      >
        <BaseSwitch.Thumb className="size-6 rounded-full bg-surface shadow-sm transition-transform duration-150 data-checked:translate-x-5 motion-reduce:transition-none rtl:data-checked:-translate-x-5" />
      </BaseSwitch.Root>
    </div>
  );
}
