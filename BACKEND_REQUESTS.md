# Requests to the backend developer

What the web app needs from the API contract (`docs/openapi.yaml`). Each item: what, why, and where
it is used. The web app does not work around a missing item: it waits.

## 1. Dashboard sales: send the combined total

**What:** `GET /admin/dashboard` → `sales` has `retail_total` and `wholesale_total`, but no total for
both. Please add `sales.total` (Money, the same final rounded USD string as the others: retail plus
wholesale for the period), and document it in the contract.

**Why:** the owner's dashboard design shows one big sales figure for the period, with the retail and
wholesale parts under it (SRS §6.2). The web app never adds up or computes prices itself (all money
comes from the server, rounded there), so without this field it can only show the two totals side by
side. With `total`, the big figure shows exactly what the server counted.

**Where:** `src/features/admin/dashboard/components/SalesOverview.tsx`.

## 2. Orders list: how many orders in each status

**What:** `GET /admin/orders` → `meta` has `total` for the current filter only. Please add the number
of orders per status for the same search and filters (everything except `status` itself), for example
`meta.status_counts: { "PENDING_CONFIRMATION": 11, "CONFIRMED": 4, ... }`, and document it in the contract.

**Why:** the owner's design for the orders list has one tab per status with its count ("بانتظار التأكيد 11").
Today the only way to get those numbers is one extra request per status on every page load (eight
requests), which makes the list slow. One field in the response the list already loads avoids that.

**Where:** `src/features/admin/orders/components/StatusTabs.tsx` (the tabs show no counts until then).

## 3. Orders list: the allowed actions on each row

**What:** `GET /admin/orders` → each `AdminOrderListItem` has no `available_actions`. Please add it, the
same field and values as in `AdminOrderDetail` (for example `advance` with its next status), and document
it in the contract.

**Why:** the owner's design puts the next step as a button on the row (for example "شحن" on a confirmed
order), so the team can move orders forward from the list. Which actions are allowed is the server's
decision (it already sends it for one order); the web app will not guess it from the status.

**Where:** `src/features/admin/orders/components/OrdersTable.tsx` (the button goes in the last column, where
the time is shown until then).

## 4. Dashboard: count "confirmed" and "preparing" apart

**What:** `GET /admin/dashboard` → `pending.confirmed_not_shipped` counts CONFIRMED **and** PREPARING
orders together. Please send the two counts apart, for example `pending.confirmed` (accepted, not started
yet) and `pending.preparing` (being prepared), and document them in the contract. The combined field can
stay for compatibility.

**Why:** the owner wants to see on the home page how many accepted orders are not started yet and how many
are being prepared, as two rows. Each row then opens the orders list on its own status tab, like every
other row. Since the orders list takes several statuses (REQ7) the row opens
both together; two counts would make two rows, each with its own tab.

**Where:** `src/features/admin/dashboard/components/PendingCards.tsx`.

## 5. Dashboard sales: the amounts in Syrian pounds too

**What:** `GET /admin/dashboard` → `sales` has `retail_total` and `wholesale_total` in dollars only. Please
add the same amounts in new Syrian pounds, rounded by the server like every other `*_syp` field (FX1):
`retail_total_syp` and `wholesale_total_syp` (and `total_syp` with item 1), and document them in the
contract.

**Why:** the owner wants every amount in the panel as dollars first, then pounds under it (FX1, as the
orders already show). The pounds of a period are the sum of each order's own pounds at its own exchange
rate, rounded the server's way, so the web app cannot work them out from the dollars and today's rate.

**Where:** `src/features/admin/dashboard/components/SalesOverview.tsx`.

## 6. Products list: how many products in each tab

**What:** `GET /admin/products` → `meta` has `total` for the current filter only. Please add the counts the
list's tabs need, for the same search and filters (category, brand, availability), for example
`meta.counts: { "all": 18, "visible": 11, "hidden": 7, "pending_pricing": 7, "incomplete": 9 }`, and
document it in the contract.

**Why:** the owner's design for the products list shows a count on each tab ("تنتظر التسعير 7"), like the
orders tabs (item 2). Without it, the counts would need one extra request per tab on every page load.

**Where:** `src/features/admin/products/components/ProductTabs.tsx`.

## 7. Dashboard: sales per day for the chart

**What:** `GET /admin/dashboard` → `sales` has the totals of the period only. Please add the sales of each
day in the period, for example `sales.daily: [{ "date": "2026-12-01", "orders_count": 3, "total": "420.00" }, …]`
(Damascus days, every day of the period even with no sales, the same orders and rounding as the totals),
and document it in the contract.

**Why:** the owner's design for the home page has a small bar chart of this month's sales, one bar per day,
today in another colour. The web app cannot build it: it would need every order of the month and would add
up prices itself, which it never does.

**Where:** `src/features/admin/dashboard/components/SalesOverview.tsx` (the chart goes in the sales cards).

## 8. Dashboard sales: average order value and the period before

**What:** `GET /admin/dashboard` → `sales`. Please add:
- `average_order_value` (Money, the server's rounding): the period's sales divided by its orders;
- `previous`: the same figures for the same number of days right before the period
  (`orders_count`, `retail_total`, `wholesale_total`, and `total` with item 1),

and document them in the contract.

**Why:** the owner's design for the top of the home page has four cards (sales, orders, average order
value, delivered orders), each with its change against the period before (for example "▲ 12%"). The web
app compares counts it gets from the API, but never divides or compares money itself, so the average and
the change of the money figures must come from the server.

**Where:** `src/features/admin/dashboard/components/SalesOverview.tsx`.
