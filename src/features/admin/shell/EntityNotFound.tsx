import { lastNotFoundDetails } from "@/lib/api/not-found-details";
import { damascusDayOf, formatDateTime } from "@/lib/format";
import { auditHref } from "../audit/schemas";
import { getAdminUser } from "../auth/session";
import { AdminErrorState } from "./AdminErrorState";
import type { EntityKey } from "./error-states";

/**
 * An item's "not found" page (server side). When the item was deleted, the API's 404 says when and by
 * whom (REQ14 2): the card adds "Deleted on … by …" and, for an account that can read the audit log,
 * a link to that day's removals by that person.
 */
export async function EntityNotFound({ entity }: { entity: EntityKey }) {
  const details = lastNotFoundDetails();
  const deletedAt = typeof details?.deleted_at === "string" ? details.deleted_at : null;
  if (!deletedAt) return <AdminErrorState variant="entity-not-found" entity={entity} />;

  const by = details?.deleted_by as { id?: number | null; name?: string | null } | null | undefined;
  const user = await getAdminUser().catch(() => null);
  const day = damascusDayOf(deletedAt);
  const audit = user?.abilities.includes("audit.view")
    ? auditHref({ kind: "remove", actor: by?.id ?? undefined, period: "custom", from: day, to: day })
    : null;

  return (
    <AdminErrorState
      variant="entity-not-found"
      entity={entity}
      deleted={{ at: formatDateTime(deletedAt), by: by?.name ?? null, auditHref: audit }}
    />
  );
}
