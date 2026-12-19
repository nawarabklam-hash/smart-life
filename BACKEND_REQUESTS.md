# Requests to the backend developer

**This file replaces every earlier BACKEND_REQUESTS file.** Everything the web app still needs from
the API is here, and only here (state of 2026-12-19). Please work from this file alone; when an item
is done, write it in the contract (`docs/openapi.yaml`) and tell us its number.

Each item: what, why, and where the web app uses it. The web app does not work around a missing item: it waits.

| # | Item | Area |
|---|---|---|
| 1 | Audit row when a staff account is refused (403) | Admin |
| 2 | 404 says when and by whom an item was deleted | Admin |
| 3 | Category tree hides empty categories | Store |
| 4 | Option types: `has_images` (which options change the pictures) | Admin + store |
| 5 | A picture linked to a combination of values (`option_value_ids`) | Admin + store |
| 6 | Instant store refresh: set `STORE_REVALIDATE_URL` and `REVALIDATE_SECRET` | Setup |
| 7 | Demo product pictures answer 404 | Seed data |
| 8 | Store shows Syrian pounds only: contract note and email amounts | Contract + emails |

## 1. Audit log: a staff account refused on an owner's page

**What:** when an admin route answers 403 for a missing ability, write an audit row
`access.denied` (actor, the route or ability asked for, IP, no request body), and add it to the
contract's actions. Or a small endpoint the panel calls when it shows the "owner only" page, for
example `POST /admin/audit/access-denied` with `{ ability }`. Please pick one and write it in the contract.

**Why:** the owner's error pages: a staff account that opens an owner's page (an old or shared link)
sees "هالصفحة للمالك بس", and the attempt shows in the audit log.

**Where:** `src/app/admin/(panel)/forbidden.tsx`, `src/features/admin/auth/session.ts` (`requireAbility`).

## 2. Not found: say when and by whom an item was deleted

**What:** on a 404 for an item that was deleted (soft delete, or an audit row `*.deleted` for that
id), `details: { deleted_at, deleted_by: ActorRef | null }`, in the contract's NotFound response.

**Why:** the owner's "not found" page for an item adds "انحذف بتاريخ {..} بواسطة {..}" with a link to the
audit log. Today a 404 says only that it is not there.

**Where:** `src/features/admin/shell/AdminErrorState.tsx` (`entity-not-found`).

## 3. Categories: hide a category with no available product

**What:** please confirm, and write in the contract's `GET /categories` description, that the tree
leaves out a category (main or child) with no visible, available product, and that it comes back on
its own when stock returns. If it does not do that today, please add it. Revalidate `home` when a
category becomes empty or comes back.

**Why:** the owner's store-shell spec: the customer only sees categories that have something to buy,
so a tap never opens an empty page. The web app cannot work this out itself without loading every
category's products.

**Where:** `src/features/categories/services.ts` (`getCategoryTree`), used by the header's category
pills (`src/components/layout/CategoryChips.tsx`) and later the categories page.

## 4. Option types: say which ones change the product's pictures

**What:** a boolean on the option type, for example `has_images` ("the pictures change with it"),
in `AdminOptionType` / `AdminOptionTypeInput` (set by the owner on the option types screen) and in
the store's `OptionTypeView`. Default: `true` for `display = swatch` (colours), `false` otherwise.
Please also refuse (422) a picture linked to a value of a type where it is `false`.

**Why:** the owner links product pictures to option values. Colours, and later screen sizes, look
different in a picture; a storage size (128 GB / 256 GB) does not, so it must not appear in the
picture's menu. Today `display` is only `swatch` or `button`, and a screen size and a storage size are
both `button`, so the panel cannot tell them apart. Until this exists the menu offers colours only.

**Where:** `src/features/admin/products/components/ProductEditor.tsx` (`imageColours`) and
`ProductImages.tsx` (the picture's option menu); later the option types form
(`src/features/admin/option-types/components/OptionTypeForm.tsx`).

## 5. Product pictures: link a picture to more than one option value

**What:** let a product picture belong to a combination of values, not to one value only. For
example `option_value_ids: integer[]` in place of `option_value_id` (on `ProductImage`, the admin
image endpoints and `PATCH .../images/{id}`): empty = a general picture. The store shows a picture
when the chosen combination contains **all** of its values. Each value must belong to one of the
product's option types, at most one value per type (422 on `option_value_ids` otherwise). Only values
of types with `has_images = true` (item 4) are allowed.

**Why:** the owner sells products whose look changes with two options, for example a TV in red or
black and in 55" or 65". A picture linked to "red" alone shows for every size; a picture of the red
55" must show only when the customer picks red **and** 55". Today a picture can carry one value only.

**Where:** the store's product gallery (`src/features/product/variants.ts`) and the admin picture
menu (`src/features/admin/products/components/ProductImages.tsx`, one choice per option group).

## 6. Instant store refresh: revalidation settings

**What:** the web app's `POST /api/revalidate` is built exactly as `x-revalidate` describes
(`X-Revalidate-Secret`, body `{ "tags": [...] }`, 200 / 401 / 422). Please set in the backend's `.env`:

    STORE_REVALIDATE_URL=http://host.docker.internal:3000/api/revalidate
    REVALIDATE_SECRET=<the same value as the web app's REVALIDATE_SECRET, sent to you separately>

(Locally the store runs on the host, so the queue container reaches it through `host.docker.internal`.
On the real server: the store's public URL + `/api/revalidate`.) Then restart the app and queue containers.

**Why:** catalog pages are cached 10 minutes for visitors. Without these settings a price, picture or
hidden product changed in the panel stays old for visitors for up to 10 minutes.

**Where:** `src/app/api/revalidate/route.ts`.

## 7. Demo product pictures answer 404

**What:** the seeded products' images point at `/storage/demo/placeholder-{sm,md,lg}.webp`
(for example `GET /products/iphone-15-pro`), and those URLs answer **404** in the local Docker setup:
`storage/app/public/demo` does not exist. Please ship the demo files with the seeder (or seed real
uploads), so every image URL the API sends opens. Pictures uploaded from the panel work.

**Why:** the store shows each product's pictures straight from these URLs. Seeded products show the
"no picture" placeholder, so their pages cannot be tested.

**Where:** `src/components/ui/ApiImage.tsx`, used by the product page gallery and the product cards.

## 8. The store shows Syrian pounds only: contract note and email amounts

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
