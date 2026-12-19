# Requests to the backend developer

What the web app needs from the API contract (`docs/openapi.yaml`). Each item: what, why, and where
it is used. The web app does not work around a missing item: it waits.

## 1. Product pictures: link a picture to more than one option value

**What:** let a product picture belong to a combination of values, not to one value only. For
example `option_value_ids: integer[]` in place of `option_value_id` (on `ProductImage`, the admin
image endpoints and `PATCH .../images/{id}`): empty = a general picture. The store shows a picture
when the chosen combination contains **all** of its values. Each value must belong to one of the
product's option types, at most one value per type (422 on `option_value_ids` otherwise). This goes
with the earlier `has_images` request: only values of types with `has_images = true` are allowed.

**Why:** the owner sells products whose look changes with two options, for example a TV in red or
black and in 55" or 65". A picture linked to "red" alone shows for every size; a picture of the red
55" must show only when the customer picks red **and** 55". Today a picture can carry one value only.

**Where:** the store's product gallery (`src/features/product/variants.ts`, `imagesFor`) and the
admin picture menu (`src/features/admin/products/components/ProductImages.tsx`, one choice per
option group).

## 2. The store shows Syrian pounds only: contract note and email amounts

**Owner's decision (2026-12-19):** the customer never sees a dollar amount or the exchange rate in
the store, in emails or anywhere else on the customer side. Dollars and the exchange rate stay in the
admin panel only. This replaces the earlier decision "العرض بالعملتين معاً" (the FX1 notes in the
contract, "اعرضوا كل سعر بالعملتين، الدولار أولاً").

**What:**
1. Update the contract's FX1 / store notes to say: the store shows `*_syp` only.
2. In the email render payload (`x-email-render`, `order`), send the pound amounts already formatted,
   like `total_syp_display`: `items[].line_total_syp_display`, `subtotal_syp_display`,
   `discount_total_syp_display` (and `delivery_fee_syp_display` if the fee is shown). The web app
   will show only these and drop the dollar ones.

**Why:** today the payload has `line_total_display`, `subtotal_display`, `discount_total_display` and
`total_display` in dollars, and only the total in pounds (`total_syp_display`). The web app must not
compute pounds itself.

**Where:** `src/features/emails/schemas.ts` and `render.ts` (order summary in customer emails).
