# Requests to the backend developer

**This file is new: it starts after the 8 items sent on 2026-12-19, and does not repeat them.**
When an item is done, write it in the contract (`docs/openapi.yaml`) and tell us its number.

Each item: what, why, and where the web app uses it. The web app does not work around a missing item: it waits.

| # | Item | Area |
|---|---|---|
| 1 | `previous_unit_price_syp` on a cart line | Store (cart) |
| 2 | A new exchange rate between the quote and the order must return `PRICE_CHANGED` | Store (checkout) |
| 3 | Email settings on the server (`MAIL_RENDER_URL`, `MAIL_RENDER_SECRET`, `ADMIN_URL`) | Server (before launch) |
| 4 | Product pictures on each order in `GET /orders` | Store (my orders) |
| 5 | A list of all products, with sort and pages (low priority) | Store (home) |
| 6 | Categories in a brand's facets, and a `category` filter on a brand's products (low priority) | Store (brand page) |
| 7 | The search limit counts the web server as one visitor | Store (search) |

## 1. Cart line: the old price in Syrian pounds

**What:** add `previous_unit_price_syp` to `CartLine`, next to `previous_unit_price`: the old unit
price in Syrian pounds, computed and rounded the same way as `unit_price_syp`. `null` when
`previous_unit_price` is `null`, or when there is no exchange rate.

**Why:** the store shows Syrian pounds only, with no dollar anywhere (owner's decision, 2026-12-19,
item 8 of the previous file). When a line's status is `price_changed`, the cart shows the old price
struck through next to the new one. Today the old price comes in dollars only, and the web app never
converts or computes prices, so it cannot show it.

**Where:** the cart and cart drawer (`POST /cart/preview`, `GET /cart` and the other cart responses).
The cart is built: today a changed line shows the new price and a "price changed" note, without the
old price. When this lands, we add the old price struck through; nothing else changes.

## 2. Checkout: the order must not change the amount in pounds silently

**What:** `POST /orders` should return `409 PRICE_CHANGED` (with `details.quote`, as today) when the
order's `total_syp` differs from the `total_syp` of the quote the customer saw. Today the contract
says the opposite (`x-implementation-notes`, the exchange-rate note): the rate is not part of
`quote_hash`, so a rate change between `/checkout/quote` and `POST /orders` does not return
`PRICE_CHANGED`, and the order silently takes the new rate. One way: put `total_syp` (or the rate)
in `quote_hash`. Any other way is fine if the result is the same.

**Why:** the store shows Syrian pounds only (owner's decision, 2026-12-19). The customer sees, for
example, 1,500,000 SYP, sends exactly that with Sham Cash and uploads the receipt, then the order is
saved with another amount. The receipt no longer matches the order, and the customer paid an amount
they never saw. With `PRICE_CHANGED` the web app shows the new total and asks the customer to
confirm before sending again (it already handles this code).

**Where:** the checkout page (`/checkout`), already built and handling `PRICE_CHANGED`. Nothing
changes on our side when this lands.

## 3. Email settings on the server (needed before launch)

**What:** set these three values in the backend's environment, locally and on the server:

| Variable | Value |
|---|---|
| `MAIL_RENDER_URL` | `{store URL}/api/email-render` (locally `http://localhost:3000/api/email-render`) |
| `MAIL_RENDER_SECRET` | the same secret as the web app's `MAIL_RENDER_SECRET` (the owner sends it separately, never in this file) |
| `ADMIN_URL` | `{store URL}/admin` (locally `http://localhost:3000/admin`): the admin panel lives inside the store app, not on port 3001 |

**Why:** the backend renders no email itself (contract `x-email-render`, T27): for every email it
asks our `/api/email-render`, signed with `MAIL_RENDER_SECRET`. That route is built on our side.
Without these values no email leaves the server: password resets ("forgot password" for customers
and staff), staff invites, order and trader emails. The admin links in emails (password reset,
invites) are built from `ADMIN_URL`, so they must point at `/admin` in the store.

**Where:** every email the backend sends. Once set, we test all emails together.

## 4. My orders: product pictures on each order

**What:** add two fields to `OrderSummary` (the items of `GET /orders`):

- `thumbnails`: the pictures of the order's first 3 items, in the order's own item order, each an
  `Image` as in `OrderItem.image` (an item without a picture is left out). An empty array when none
  of them has one.
- `line_count`: how many lines (products) the order has, so the card can show "+2" after the 3
  pictures. (`item_count` counts pieces, not lines, so it cannot be used for this.)

**Why:** the owner's design for "My orders" shows, on each order card, small pictures of the first
3 products and "+X" for the rest. Today `OrderSummary` has no pictures, and calling
`GET /orders/{number}` for every card would be one extra request per order, which we do not do.

**Where:** the "My orders" page (`/account/orders`), built now without the pictures (the payment
method sits in their place). When this lands, we add the pictures; nothing else changes.

## 5. A list of all products (low priority)

**What:** `GET /products` (or any path you prefer): every visible product as `ProductCard`, with
the same parameters as the category list: `sort` (`newest`, `price_asc`, `price_desc`), `page`,
`per_page` (up to 48), `available`, `opt[..][]`, `brand[]`; and its facets endpoint like
`/categories/{slug}/facets`. Same rules as the other lists (retail for guests, wholesale with a
trader's token, hidden products left out).

**Why:** the home page's "New arrivals" (the 12 of `/home.latest`) and "Featured products" sections
need a "View all" link. Today there is no list without a category, a brand or a search word
(`/search` needs `q` of 2 letters or more), so the home page is built without that link.

**Where:** the home page (`/`), built now without "View all". When this lands, we add the link to a
new "all products" page; nothing else changes.

## 6. Brand page: filter by category (low priority)

**What:**
- In `GET /brands/{slug}/facets`: add `categories`, the categories that have products of this brand,
  each with `id`, `slug`, `name` and `count` (like `brands` in other facets).
- In `GET /brands/{slug}/products` and its facets: accept a `category` filter (a category id or
  slug; a main category includes its sub-categories, as on the category page).

**Why:** the owner's design for the brand page (`/b/{slug}`) shows, under the title, a row of buttons:
"All", then each category with products of this brand (for example Samsung: Mobiles, Headphones,
TVs). Today the brand facets have no categories and the brand list cannot be filtered by category,
so the page is built without that row.

**Where:** the brand page (`/b/{slug}`), built now without the category buttons. When this lands, we
add the row; nothing else changes.

## 7. Search: the per-address limit and the web server

**What:** a way for the web server's own calls to `GET /search` and `GET /search/facets` not to
share one visitor's limit (60 a minute). For example a secret header the API recognises, with a
higher limit. Please write the header in the contract.

**Why:** the search page is drawn on our server and its results are cached for everyone, so the call
cannot carry a visitor's address. All visitors together then have 60 new searches a minute, and the
61st sees "try again shortly".

Nothing is needed for the other limits (sign-in, sign-up, passwords, suggestions, barcode): the web
app now sends the visitor's address in `X-Forwarded-For`, which the API already reads.

**Where:** the search page (`/search?q=`).
