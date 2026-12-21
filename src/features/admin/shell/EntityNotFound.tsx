import { getAdminUser } from "../auth/session";
import { AdminErrorState } from "./AdminErrorState";
import type { EntityKey } from "./error-states";

/**
 * An item's "not found" page (server side): whether this account may open the audit log decides if
 * a deleted item's note links there (REQ14 2). The note itself is asked for by the card.
 */
export async function EntityNotFound({ entity }: { entity: EntityKey }) {
  const user = await getAdminUser().catch(() => null);
  return <AdminErrorState variant="entity-not-found" entity={entity} canAudit={user?.abilities.includes("audit.view") ?? false} />;
}
