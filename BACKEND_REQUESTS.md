# Requests to the backend developer

What the web app needs from the API contract (`docs/openapi.yaml`). Each item: what, why, and where
it is used. The web app does not work around a missing item: it waits.

## 1. Traders list: orders, wholesale purchases, who decided, sort and tab counts

**What:** `GET /admin/traders` (`AdminTraderListItem`) lacks what the owner's new traders table shows:
- `orders_count`: the trader's orders (same meaning as `orders_count` in `GET /admin/customers`);
- `wholesale_total` (Money): the trader's **confirmed wholesale** purchases (like `confirmed_total` in
  the customers list, only the wholesale-priced orders; say if you prefer all confirmed orders);
- `decided_by`: `{id, name}` of the admin who made the last decision shown in `decided_at`
  (approve, reject, suspend, reactivate), `null` for "حوّله المالك" if not recorded, or for pending;
- `sort`: `orders` / `-orders`, `total` / `-total` (on `wholesale_total`), with today's order as the
  default (pending oldest first, the others as now); 422 on an unknown value, like the customers list;
- `meta.status_counts`: `{pending, approved, rejected, suspended}` for the same search (`q`), without
  `status`, like `meta.status_counts` in the orders list. Today the panel asks four times with
  `per_page=1` to fill the tab counts.

**Why:** the owner wants the traders page to match the customers page: an "الطلبات" and a
"مشتريات الجملة" column (sortable, "—" for zero), "by {name}" under the decision date, and a count on
every tab.

**Where:** `src/features/admin/traders/components/TradersTable.tsx` (columns),
`src/features/admin/traders/screens/TradersScreen.tsx` (tab counts).
