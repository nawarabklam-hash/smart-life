import { cn } from "@/lib/utils";

/**
 * Store button classes (CLAUDE.md, Design: all buttons match). Use on <button> and on links that
 * look like buttons: `<Link className={buttonStyles({ variant: "secondary" })}>`.
 */
const base =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:pointer-events-none disabled:opacity-50";

const variants = {
  primary: "bg-primary text-on-primary hover:bg-primary-hover",
  secondary: "border border-border bg-surface text-fg hover:bg-surface-muted",
  ghost: "text-primary-on-soft hover:bg-surface-muted",
} as const;

export function buttonStyles({ variant = "primary", className }: { variant?: keyof typeof variants; className?: string } = {}) {
  return cn(base, variants[variant], className);
}
