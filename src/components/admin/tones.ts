/**
 * The admin's colours by name (owner's system, 2026-12-14), one place for every badge, dot and soft
 * square. Two families that never mix:
 * - sections: home (dashboard) · sales (orders, customers, traders) · catalog · marketing · system
 *   (the store and admin groups: locations, staff, audit, settings);
 * - meanings, the same in every section: success · warning · danger · info · neutral.
 * Every text colour passes 4.5:1 on its soft background (admin.css).
 */
export type SectionTone = "home" | "sales" | "catalog" | "marketing" | "system";
export type MeaningTone = "success" | "warning" | "danger" | "info" | "neutral";
export type Tone = SectionTone | MeaningTone;

type ToneClasses = {
  /** Icon square or circle, or a badge: soft background, dark text. */
  soft: string;
  /** A small solid dot. */
  dot: string;
};

export const tones: Record<Tone, ToneClasses> = {
  sales: { soft: "bg-sales-tint text-sales-text", dot: "bg-sales" },
  catalog: { soft: "bg-catalog-tint text-catalog-text", dot: "bg-catalog" },
  marketing: { soft: "bg-marketing-tint text-marketing-text", dot: "bg-marketing" },
  home: { soft: "bg-home-tint text-home-text", dot: "bg-home" },
  system: { soft: "bg-system-tint text-system-text", dot: "bg-system" },
  success: { soft: "bg-success-soft text-success", dot: "bg-success" },
  warning: { soft: "bg-warning-soft text-warning", dot: "bg-amber" },
  danger: { soft: "bg-danger-soft text-danger", dot: "bg-danger" },
  info: { soft: "bg-info-soft text-info", dot: "bg-info" },
  neutral: { soft: "bg-tab-count text-chip-ink", dot: "bg-muted-foreground" },
};
