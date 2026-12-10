# Requests to the backend developer

What the web app needs from the API contract (`docs/openapi.yaml`). Each item: what, why, and where
it is used. The web app does not work around a missing item: it waits.
Numbers continue from the earlier requests, which are all done.

## 6. Orders list: filter by more than one status

**What:** `GET /admin/orders` takes one `status`. Please accept several, for example `status[]=CONFIRMED&status[]=PREPARING`
(the same array shape as `brand[]` in the store's lists), and document it in the contract.

**Why:** the dashboard card `pending.confirmed_not_shipped` counts orders that are CONFIRMED **or**
PREPARING (its description in the contract). Each order card opens the orders list filtered to what it
counts (SRS §6.2, and AUDIT1 asks the same for the two new cards). This card cannot: one status shows
only part of its count, so the number on the card and the list would not match. Until then the card is
not a link. The same filter also lets the owner see "everything still to deliver" in one list.

**Where:** `src/features/admin/dashboard/components/PendingCards.tsx` (the card's link) and the orders
filters in `src/features/admin/orders/`.
