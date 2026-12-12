# Requests to the backend developer

What the web app needs from the API contract (`docs/openapi.yaml`). Each item: what, why, and where
it is used. The web app does not work around a missing item: it waits.

## 1. Orders list: filter by more than one status

**What:** `GET /admin/orders` takes one `status`. Please accept several, for example `status[]=CONFIRMED&status[]=PREPARING`
(the same array shape as `brand[]` in the store's lists), and document it in the contract.

**Why:** the dashboard card `pending.confirmed_not_shipped` counts orders that are CONFIRMED **or**
PREPARING (its description in the contract). Each order card opens the orders list filtered to what it
counts (SRS §6.2, and AUDIT1 asks the same for the two new cards). This card cannot: one status shows
only part of its count, so the number on the card and the list would not match. Until then the card is
not a link. The same filter also lets the owner see "everything still to deliver" in one list.

**Where:** `src/features/admin/dashboard/components/PendingCards.tsx` (the card's link) and the orders
filters in `src/features/admin/orders/`.

## 2. Deleting a category used by a coupon: 500 instead of 409

**What:** `DELETE /admin/categories/{id}` on an empty category (no products, no children) that a coupon
still points to (`scope: category`, `category_id` = this category) answers **500**. The database refuses
the delete (`coupons_category_id_foreign`, `ON DELETE RESTRICT`) and the exception reaches the response
with its SQL and stack trace. Please answer **409 `IN_USE`** with a translated message, like a category
with products, and add this case to the endpoint's description in the contract.

**How to see it:** create a category, create a coupon with `scope: category` on it, then delete the
category.

**Why:** the owner sees only our generic "could not delete" message and cannot know that a coupon is the
reason. With a 409 and a clear message (for example: stop or change the coupon first), the delete dialog
shows the server's message as is. A 500 with a stack trace should also never reach a client.

**Where:** the delete dialog in `src/features/admin/categories/components/DeleteCategory.tsx`.

## 3. Local Docker: uploaded images return 403

**What:** with the development setup (`compose.yaml`, `MEDIA_DRIVER=local`), `POST /admin/uploads` works
and saves the file under `storage/app/public/uploads/...`, but its `url`
(`http://localhost:8000/storage/uploads/...webp`) answers **403**. The `web` (nginx) container mounts only
`./public`, and there is no `public/storage` link that nginx can follow, so nothing under `/storage` is
served. Please make the local setup serve the public disk (for example mount `storage/app/public` into
the nginx container at `public/storage`, or document the steps), so images show while we build.

**How to see it:** upload any image with `purpose: brand`, then open the returned `url`.

**Why:** every image in the panel (brand logos now; category images, banners and product images next)
shows only a placeholder on the developer's machine, so we cannot check how they look. Saving the path
works. Production uses Cloudinary (README), so this is about the local setup only.

**Where:** `src/features/admin/uploads/components/ImageField.tsx` and every list that shows an image.

## 4. Default ADMIN_URL: the panel now lives at {site}/admin

**What:** `.env.example` has `ADMIN_URL=http://localhost:3001`. Please change the default to
`http://localhost:3000/admin`, and say in the README that in production it is `https://{site}/admin`.

**Why:** the TD (decision 03) had the admin panel as a separate app on its own port, so `3001` was right
then. The owner has since decided that the store and the panel are one app: the panel is under `/admin`
on the same site. The API builds panel email links as `ADMIN_URL + /reset-password?token=…&email=…`
(staff invites and password resets, `EmailLinks.php`). With `3001` those links open nothing; with
`http://localhost:3000/admin` they open our page `/admin/reset-password`, which is ready. Only the
default value changes: no code.

**How to see it:** add a staff member from the panel; the invite link points to `localhost:3001`.
(Emails also need the web app's render route, T27, which we are building next.)

**Where:** `.env.example` and the README of the API. On our side: `src/app/admin/reset-password/page.tsx`.

## 5. Dashboard sales: send the combined total

**What:** `GET /admin/dashboard` → `sales` has `retail_total` and `wholesale_total`, but no total for
both. Please add `sales.total` (Money, the same final rounded USD string as the others: retail plus
wholesale for the period), and document it in the contract.

**Why:** the owner's dashboard design shows one big sales figure for the period, with the retail and
wholesale parts under it (SRS §6.2). The web app never adds up or computes prices itself (all money
comes from the server, rounded there), so without this field it can only show the two totals side by
side. With `total`, the big figure shows exactly what the server counted.

**Where:** `src/features/admin/dashboard/components/SalesCard.tsx`.

## 6. Orders list: how many orders in each status

**What:** `GET /admin/orders` → `meta` has `total` for the current filter only. Please add the number
of orders per status for the same search and filters (everything except `status` itself), for example
`meta.status_counts: { "PENDING_CONFIRMATION": 11, "CONFIRMED": 4, ... }`, and document it in the contract.

**Why:** the owner's design for the orders list has one tab per status with its count ("بانتظار التأكيد 11").
Today the only way to get those numbers is one extra request per status on every page load (eight
requests), which makes the list slow. One field in the response the list already loads avoids that.

**Where:** `src/features/admin/orders/components/StatusTabs.tsx` (the tabs show no counts until then).

## 7. Orders list: the allowed actions on each row

**What:** `GET /admin/orders` → each `AdminOrderListItem` has no `available_actions`. Please add it, the
same field and values as in `AdminOrderDetail` (for example `advance` with its next status), and document
it in the contract.

**Why:** the owner's design puts the next step as a button on the row (for example "شحن" on a confirmed
order), so the team can move orders forward from the list. Which actions are allowed is the server's
decision (it already sends it for one order); the web app will not guess it from the status.

**Where:** `src/features/admin/orders/components/OrdersTable.tsx` (the button goes in the last column, where
the time is shown until then).

## 8. Dashboard: count "confirmed" and "preparing" apart

**What:** `GET /admin/dashboard` → `pending.confirmed_not_shipped` counts CONFIRMED **and** PREPARING
orders together. Please send the two counts apart, for example `pending.confirmed` (accepted, not started
yet) and `pending.preparing` (being prepared), and document them in the contract. The combined field can
stay for compatibility.

**Why:** the owner wants to see on the home page how many accepted orders are not started yet and how many
are being prepared, as two rows. Each row then opens the orders list on its own status tab, like every
other row. Today this row opens nothing: one status shows only part of its count (see item 1). With two
counts it works without item 1.

**Where:** `src/features/admin/dashboard/components/PendingList.tsx`.

## 9. Dashboard sales: the amounts in Syrian pounds too

**What:** `GET /admin/dashboard` → `sales` has `retail_total` and `wholesale_total` in dollars only. Please
add the same amounts in new Syrian pounds, rounded by the server like every other `*_syp` field (FX1):
`retail_total_syp` and `wholesale_total_syp` (and `total_syp` with item 5), and document them in the
contract.

**Why:** the owner wants every amount in the panel as dollars first, then pounds under it (FX1, as the
orders already show). The pounds of a period are the sum of each order's own pounds at its own exchange
rate, rounded the server's way, so the web app cannot work them out from the dollars and today's rate.

**Where:** `src/features/admin/dashboard/components/SalesCard.tsx`.

## 10. Products list: how many products in each tab

**What:** `GET /admin/products` → `meta` has `total` for the current filter only. Please add the counts the
list's tabs need, for the same search and filters (category, brand, availability), for example
`meta.counts: { "all": 18, "visible": 11, "hidden": 7, "pending_pricing": 7, "incomplete": 9 }`, and
document it in the contract.

**Why:** the owner's design for the products list shows a count on each tab ("تنتظر التسعير 7"), like the
orders tabs (item 6). Without it, the counts would need one extra request per tab on every page load.

**Where:** `src/features/admin/products/components/ProductTabs.tsx`.
