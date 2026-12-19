# Requests to the backend developer

What the web app needs from the API contract (`docs/openapi.yaml`). Each item: what, why, and where
it is used. The web app does not work around a missing item: it waits.

## 1. Demo product pictures answer 404

**What:** the seeded products' images point at `/storage/demo/placeholder-{sm,md,lg}.webp`
(for example `GET /products/iphone-15-pro`), and those URLs answer **404** in the local Docker setup:
`storage/app/public/demo` does not exist. Please ship the demo files with the seeder (or seed real
uploads), so every image URL the API sends opens. Pictures uploaded from the panel work.

**Why:** the store shows each product's pictures straight from these URLs. Seeded products show the
"no picture" placeholder, so their pages cannot be tested.

**Where:** `src/components/ui/ApiImage.tsx`, used by the product page gallery and the product cards.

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
