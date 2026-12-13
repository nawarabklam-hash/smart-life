/**
 * Section tones of the admin (owner's design): every section has one colour, used for its page
 * icon, the top line of its stat cards and its empty states, so the colour tells where you are.
 * orders: blue · catalog: violet · customers and traders: green · marketing: amber · store and admin: navy.
 * Every text colour passes 4.5:1 on its soft background (admin.css).
 */
export type Tone = "blue" | "violet" | "green" | "amber" | "navy" | "red" | "gray";

type ToneClasses = {
  /** Icon square or circle: soft background, ink icon. */
  soft: string;
  /** The 3px line on top of a stat card. */
  line: string;
  /** A badge: soft background, ink text. */
  badge: string;
  /** A small solid dot. */
  dot: string;
};

export const tones: Record<Tone, ToneClasses> = {
  blue: { soft: "bg-brand-soft text-brand-ink", line: "bg-primary", badge: "bg-brand-soft text-brand-ink", dot: "bg-primary" },
  violet: { soft: "bg-violet-soft text-violet-ink", line: "bg-violet", badge: "bg-violet-soft text-violet-ink", dot: "bg-violet" },
  green: { soft: "bg-success-soft text-success", line: "bg-green", badge: "bg-success-soft text-success", dot: "bg-green" },
  amber: { soft: "bg-warning-soft text-warning", line: "bg-amber", badge: "bg-warning-soft text-warning", dot: "bg-amber" },
  navy: { soft: "bg-line text-navy", line: "bg-navy", badge: "bg-line text-navy", dot: "bg-navy" },
  red: { soft: "bg-danger-soft text-danger", line: "bg-red", badge: "bg-danger-soft text-danger", dot: "bg-red" },
  gray: { soft: "bg-muted text-soft-foreground", line: "bg-muted-foreground", badge: "bg-muted text-soft-foreground", dot: "bg-muted-foreground" },
};
