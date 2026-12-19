# Requests to the backend developer

**This file is new: it starts after the 8 items sent on 2026-12-19, and does not repeat them.**
When an item is done, write it in the contract (`docs/openapi.yaml`) and tell us its number.

Each item: what, why, and where the web app uses it. The web app does not work around a missing item: it waits.

| # | Item | Area |
|---|---|---|
| 1 | `previous_unit_price_syp` on a cart line | Store (cart) |
| 2 | Store token: the contract says "no expiry", SEC1 says 30 days | Contract |

## 1. Cart line: the old price in Syrian pounds

**What:** add `previous_unit_price_syp` to `CartLine`, next to `previous_unit_price`: the old unit
price in Syrian pounds, computed and rounded the same way as `unit_price_syp`. `null` when
`previous_unit_price` is `null`, or when there is no exchange rate.

**Why:** the store shows Syrian pounds only, with no dollar anywhere (owner's decision, 2026-12-19,
item 8 of the previous file). When a line's status is `price_changed`, the cart shows the old price
struck through next to the new one. Today the old price comes in dollars only, and the web app never
converts or computes prices, so it cannot show it.

**Where:** the cart and cart drawer (`POST /cart/preview`, `GET /cart` and the other cart responses),
when the cart is built.

## 2. Store token: two answers on expiry

**What:** the contract gives two answers. `components.securitySchemes.storeToken` says the store
token has no automatic expiry ("بلا انتهاء تلقائي"). `x-frontend-changes.SEC1` and `x-implementation-notes.SEC1` say
it expires after 30 days with `401 UNAUTHENTICATED`. Please fix the `storeToken` description to say
what the server does (we understand: 30 days, `SANCTUM_EXPIRATION`).

**Why:** the web app sets its login cookie's lifetime from this, and handles the 401 by clearing the
cookie and sending the customer to the login page. One clear answer avoids a cookie that outlives
its token.

**Where:** the store login and the BFF (`/api/proxy`), when accounts are built.
