import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * A choice as a card with a radio (owner's checkout spec: saved addresses, payment methods). The whole
 * row picks it; the native radio keeps keyboards and screen readers right. `children` opens under
 * the row while it is chosen (the Sham Cash details), outside the label so its buttons stay their own.
 */
export function ChoiceCard({
  title,
  description,
  end,
  children,
  className,
  ...radio
}: {
  title: ReactNode;
  description?: ReactNode;
  end?: ReactNode;
  children?: ReactNode;
  className?: string;
} & Omit<ComponentProps<"input">, "type" | "className" | "children">) {
  return (
    <div
      className={cn(
        "rounded-xl border bg-surface transition-colors has-checked:border-primary has-checked:ring-1 has-checked:ring-primary",
        radio.disabled ? "border-border opacity-60" : "border-border hover:border-fg-subtle",
        className,
      )}
    >
      <label
        className={cn(
          "flex items-start gap-3 rounded-xl p-3.5 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary",
          radio.disabled ? "cursor-not-allowed" : "cursor-pointer",
        )}
      >
        {/* Our own circle (owner, 2026-12-21): an empty ring, then a blue ring with a dot when chosen. */}
        <input
          type="radio"
          className="mt-0.5 size-5 shrink-0 appearance-none rounded-full border-[1.5px] border-checkbox-border bg-transparent checked:border-primary checked:bg-primary checked:shadow-[inset_0_0_0_3px_var(--color-surface)] focus-visible:outline-none"
          {...radio}
        />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-bold">{title}</span>
          {description ? <span className="mt-0.5 block text-[13px]/5 text-fg-muted">{description}</span> : null}
        </span>
        {end}
      </label>
      {children}
    </div>
  );
}
