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

## 2. Customers list: filter by sign-up date

**What:** `GET /admin/customers` has no date filter. Please accept `from` and `to` (`Y-m-d`, Damascus
days, both inclusive, like `GET /admin/orders`), applied to the sign-up date, with the same
VALIDATION_FAILED when `to` is before `from`. Document them in the contract.

**Why:** the owner wants a "new customers this month" card over the customers list. With the filter,
the card's number is the list's own `meta.total` (from the 1st of the month to today) and a click
opens exactly those customers. There is no other way to count them without computing on the client.

**Where:** `src/features/admin/customers/screens/CustomersScreen.tsx` (the cards over the list).

## 3. One account per phone number

**What:** today two accounts can register with the same phone (the local data has two "خالد العلي"
accounts with +963955333444). The owner wants a phone number to belong to one account only:
- `POST /auth/register`: reject a phone already used by another account with VALIDATION_FAILED on
  `phone`, and a clear translated message (for example "رقم الهاتف مستخدم بحساب آخر.");
- the same rule wherever an account's phone can change (profile update, admin edits if any);
- compare the normalized phone (`Phone::normalize`), so "0944 123 456" and "+963944123456" are the same.

**Please decide and tell us:**
- the phone stays optional for a retail customer: only a phone that is sent is checked;
- what happens to the accounts that already share a phone, before a unique index can be added;
- whether a blocked account's phone counts as used (`phone_matches_blocked` already warns on orders).

**Why:** the owner's decision: one person, one account, and a clear message on the sign-up form.

**Where:** the store's sign-up form (shows the server's message under the phone field); no change in
the admin.

## 4. Orders: remove the fraud mark

**What:** an order is marked as fraud only when it is cancelled (`fraud=true` on
`POST /admin/orders/{id}/cancel`), and nothing can take the mark off. Please add
`POST /admin/orders/{id}/unmark-fraud` (or a field on an existing endpoint, as you prefer):
- sets `is_fraud` to false; 409 STATE_CONFLICT if the order is not marked;
- who may do it (owner only, like `orders.revert`?) and its ability in `x-ability`;
- an audit entry (`order.fraud_removed` or similar) and a line in `admin_timeline` if you think it fits;
- `available_actions` lists it (for example `unmark_fraud`) when the user may do it, so the panel
  shows the button only then.

**Why:** the owner's design puts a "remove the fraud mark" button on a cancelled order's status card,
for an order marked by mistake.

**Where:** `src/features/admin/orders/components/OrderStatusCard.tsx`.
