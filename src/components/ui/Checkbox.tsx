import { Check } from "lucide-react";
import type { ReactNode } from "react";

/**
 * A checkbox row (owner's category spec): the whole row, 44px tall, toggles it. Empty: a clear box
 * with a 1.5px edge. Checked: filled with `primary` and a check mark in `on-primary` (white, dark in
 * dark mode). A native checkbox underneath, so keyboards and screen readers get the real thing.
 * The edges are rings (a 1.5px border shows as 1px in Chrome).
 */
export function Checkbox({
  checked,
  onChange,
  children,
  end,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  children: ReactNode;
  /** Shown at the row's end (a count). */
  end?: ReactNode;
}) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg text-sm has-focus-visible:outline-2 has-focus-visible:outline-primary">
      <span className="relative grid size-5 shrink-0 place-items-center">
        <input
          type="checkbox"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
          className="peer size-5 cursor-pointer appearance-none rounded-[5px] ring-[1.5px] ring-checkbox-border ring-inset checked:bg-primary checked:ring-primary focus-visible:outline-none"
        />
        <Check className="pointer-events-none absolute size-3.5 text-on-primary opacity-0 peer-checked:opacity-100" strokeWidth={3.5} aria-hidden />
      </span>
      <span className="flex-1">{children}</span>
      {end}
    </label>
  );
}
