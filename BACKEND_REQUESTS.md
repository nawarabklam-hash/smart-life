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

## 2. Products list: the wholesale price next to the retail price

**What:** `GET /admin/products` (`AdminProductListItem`) has `display_retail_price` only. Add
`display_wholesale_price` (Money, nullable): the wholesale price actually applied to the same variant
(`effective_wholesale_price`: the manual one or the category's percentage). Owner only
(`prices.manage`), dropped for staff like the other wholesale fields (SRS §6.1).

**Why:** the owner wants the price column to show "retail $X" and, under it, "wholesale $Y" (or "—").

**Where:** `src/features/admin/products/components/QuickPrice.tsx`.

## 3. Products list: actions on several products at once

**What:** one call for many products, with a list of ids, for example:
- `PATCH /admin/products/visibility` `{ids: [..], is_visible}` (products.manage);
- `PATCH /admin/products/category` `{ids: [..], category_id}` (products.manage, a leaf category);
- `DELETE /admin/products` `{ids: [..]}` (catalog.delete, owner only). A product that is in an order
  cannot be deleted (409 `IN_USE` today): say which ids were not deleted, e.g. in `details`.

The response says how many changed. One audit entry per product, as for single changes.

**Why:** the owner wants a checkbox on each row and in the header. When products are picked, a bar
shows above the table: "n selected · hide · show · change category · delete". Sending one request per
product would be slow, could half-fail, and spreads one action over many audit entries.

**Where:** `src/features/admin/products/components/ProductsTable.tsx`.
