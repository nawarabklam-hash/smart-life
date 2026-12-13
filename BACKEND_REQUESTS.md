# Requests to the backend developer

What the web app needs from the API contract (`docs/openapi.yaml`). Each item: what, why, and where
it is used. The web app does not work around a missing item: it waits.

## 1. Customers list: sorting

**What:** `GET /admin/customers` has no sort. Please accept `sort` with these values (newest first stays
the default), and document them in the contract:
- `orders` / `-orders`: by `orders_count`;
- `total` / `-total`: by `confirmed_total`;
- `created` / `-created`: by sign-up date (`-created`, newest first, is today's order).

**Why:** the owner's design lets the team sort the customers table by clicking the "orders", "confirmed
purchases" and "sign-up" headers, with an arrow showing the direction (for example to find the best
customers). The list is paged on the server, so sorting one page in the browser would show the wrong
customers: it must be the server's.

**Where:** `src/features/admin/customers/components/CustomersTable.tsx` (the column headers).
