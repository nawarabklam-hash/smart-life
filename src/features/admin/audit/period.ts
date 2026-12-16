import { shiftDay } from "@/lib/format";
import type { AuditApiQuery, AuditQuery } from "./schemas";

/**
 * The period as the API's Damascus days. `today` is the Damascus day (from the server), so a period
 * never depends on the browser's clock. "Last 7 days" includes today.
 */
export function auditApiQuery(query: AuditQuery, today: string): AuditApiQuery {
  const base = { actor: query.actor, type: query.type, kind: query.kind, q: query.q };
  switch (query.period) {
    case "today":
      return { ...base, from: today, to: today };
    case "7d":
      return { ...base, from: shiftDay(today, -6), to: today };
    case "30d":
      return { ...base, from: shiftDay(today, -29), to: today };
    case "custom":
      return { ...base, from: query.from, to: query.to };
  }
}
