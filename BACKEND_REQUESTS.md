# Requests to the backend developer

What the web app needs from the API contract (`docs/openapi.yaml`). Each item: what, why, and where
it is used. The web app does not work around a missing item: it waits.

## 1. Audit log: a staff account refused on an owner's page

**What:** when an admin route answers 403 for a missing ability, write an audit row
`access.denied` (actor, the route or ability asked for, IP, no request body), and add it to the
contract's actions. Or a small endpoint the panel calls when it shows the "owner only" page, for
example `POST /admin/audit/access-denied` with `{ ability }`. Please pick one and write it in the contract.

**Why:** the owner's error pages: a staff account that opens an owner's page (an old or shared link)
sees "هالصفحة للمالك بس", and the attempt shows in the audit log.

**Where:** `src/app/admin/(panel)/forbidden.tsx`, `src/features/admin/auth/session.ts` (`requireAbility`).

## 2. Not found: say when and by whom an item was deleted

**What:** on a 404 for an item that was deleted (soft delete, or an audit row `*.deleted` for that
id), `details: { deleted_at, deleted_by: ActorRef | null }`, in the contract's NotFound response.

**Why:** the owner's "not found" page for an item adds "انحذف بتاريخ {..} بواسطة {..}" with a link to the
audit log. Today a 404 says only that it is not there.

**Where:** `src/features/admin/shell/AdminErrorState.tsx` (`entity-not-found`).
