/**
 * The admin's colours by name (owner's system, 2026-12-14), one place for every badge, dot and soft
 * square. Two families that never mix:
 * - sections: orders · people (customers, traders) · catalog · marketing · store (locations) ·
 *   admin (staff, audit, settings) · home (neutral navy);
 * - meanings, the same in every section: success · warning · danger · info · neutral.
 * Every text colour passes 4.5:1 on its soft background (admin.css).
 */
export type SectionTone = "orders" | "people" | "catalog" | "marketing" | "store" | "admin" | "home";
export type MeaningTone = "success" | "warning" | "danger" | "info" | "neutral";
export type Tone = SectionTone | MeaningTone;

type ToneClasses = {
  /** Icon square or circle, or a badge: soft background, dark text. */
  soft: string;
  /** A small solid dot. */
  dot: string;
};

export const tones: Record<Tone, ToneClasses> = {
  orders: { soft: "bg-orders-tint text-orders-text", dot: "bg-orders" },
  people: { soft: "bg-people-tint text-people-text", dot: "bg-people" },
  catalog: { soft: "bg-catalog-tint text-catalog-text", dot: "bg-catalog" },
  marketing: { soft: "bg-marketing-tint text-marketing-text", dot: "bg-marketing" },
  store: { soft: "bg-store-tint text-store-text", dot: "bg-store" },
  admin: { soft: "bg-admin-tint text-admin-text", dot: "bg-admin" },
  home: { soft: "bg-home-tint text-home-text", dot: "bg-home" },
  success: { soft: "bg-success-soft text-success", dot: "bg-success" },
  warning: { soft: "bg-warning-soft text-warning", dot: "bg-amber" },
  danger: { soft: "bg-danger-soft text-danger", dot: "bg-danger" },
  info: { soft: "bg-info-soft text-info", dot: "bg-info" },
  neutral: { soft: "bg-tab-count text-chip-ink", dot: "bg-muted-foreground" },
};
