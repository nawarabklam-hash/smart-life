import type { AuditLog } from "./schemas";

/*
 * One place that reads an audit action (owner's design): what kind of change it is (the row's icon
 * and colour), and which sentence says it (messages Audit.verb, keyed by the action with "_" for ".").
 * Actions are an open list on the server: an unknown one falls back to "عدّل {النوع}" and is logged in
 * development so its sentence gets added.
 */

export type AuditKind = "create" | "update" | "status" | "remove" | "access";

const removeEnds = ["deleted", "cancel", "disabled", "blocked", "rejected", "reject_receipt", "suspended"];
const createEnds = ["created", "invited", "duplicated", "images_uploaded", "note_added"];
const statusEnds = [
  "confirm",
  "advance",
  "revert",
  "visibility_changed",
  "availability_changed",
  "approved",
  "reactivated",
  "enabled",
  "unblocked",
  "converted",
  "fraud_removed",
];

/** The last part of "order.reject_receipt" is "reject_receipt". */
function tail(action: string): string {
  return action.slice(action.indexOf(".") + 1);
}

export function kindOf(action: string): AuditKind {
  if (action === "access.denied") return "access";
  const end = tail(action);
  if (removeEnds.includes(end)) return "remove";
  if (createEnds.includes(end)) return "create";
  if (statusEnds.includes(end)) return "status";
  return "update";
}

/** The messages key of an action's sentence. */
export const verbKey = (action: string) => action.replaceAll(".", "_");

const reported = new Set<string>();

/** Logs a missing sentence once per action, in development only. */
export function reportMissingVerb(action: string) {
  if (process.env.NODE_ENV === "production" || reported.has(action)) return;
  reported.add(action);
  console.warn(`[audit] no sentence for "${action}": add Audit.verb.${verbKey(action)} to messages/admin/ar.json`);
}

/** Fields whose values are long texts: the row says "changed X" and offers the difference. */
export const longFields = new Set([
  "description_ar",
  "description_en",
  "content_ar",
  "content_en",
  "body",
  "instructions_ar",
  "instructions_en",
  "seo_desc_ar",
  "seo_desc_en",
]);

/** Fields that only say where something sits in a list: not worth a line in the summary. */
const quietFields = new Set(["ids", "sort", "featured_sort"]);

/** The changed fields of a row, in the server's order, before first. */
export function changedFields(log: Pick<AuditLog, "before" | "after">): string[] {
  return [...new Set([...Object.keys(log.before ?? {}), ...Object.keys(log.after ?? {})])];
}

export function summaryFields(log: Pick<AuditLog, "before" | "after">): { short: string[]; long: string[] } {
  const fields = changedFields(log).filter((field) => !quietFields.has(field));
  return { short: fields.filter((field) => !longFields.has(field)), long: fields.filter((field) => longFields.has(field)) };
}

/**
 * Rows that read as one (owner's design): back to back, the same person, the same action and the
 * same kind of item, each within 10 minutes of the one before. Newest first, as the API sends them.
 */
export function bundle<T extends Pick<AuditLog, "action" | "subject_type" | "actor" | "created_at">>(logs: T[]): T[][] {
  const groups: T[][] = [];
  for (const log of logs) {
    const group = groups.at(-1);
    const last = group?.at(-1);
    const same =
      last &&
      last.action === log.action &&
      last.subject_type === log.subject_type &&
      (last.actor?.id ?? null) === (log.actor?.id ?? null) &&
      Math.abs(new Date(last.created_at).getTime() - new Date(log.created_at).getTime()) <= 10 * 60 * 1000;
    if (group && same) group.push(log);
    else groups.push([log]);
  }
  return groups;
}
