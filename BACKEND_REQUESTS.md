# Requests to the backend developer

What the web app needs from the API contract (`docs/openapi.yaml`). Each item: what, why, and where
it is used. The web app does not work around a missing item: it waits.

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

## 4. Demo product pictures answer 404

**What:** the seeded products' images point at `/storage/demo/placeholder-{sm,md,lg}.webp`
(for example `GET /products/iphone-15-pro`), and those URLs answer **404** in the local Docker setup:
`storage/app/public/demo` does not exist and `public/storage` is not linked. Please ship the demo files
with the seeder (or seed real uploads) and run `php artisan storage:link` in the container setup,
so every image URL the API sends opens.

**Why:** the store shows each product's pictures straight from these URLs. Today every product page
and card shows the "no picture" placeholder, so the pictures cannot be tested.

**Where:** `src/components/ui/ApiImage.tsx`, used by the product page gallery and the product cards.

## 5. Option types: say which ones change the product's pictures

**What:** a boolean on the option type, for example `has_images` ("the pictures change with it"),
in `AdminOptionType` / `AdminOptionTypeInput` (set by the owner on the option types screen) and in
the store's `OptionTypeView`. Default: `true` for `display = swatch` (colours), `false` otherwise.
Please also refuse (422 on `option_value_id`) a picture linked to a value of a type where it is `false`.

**Why:** the owner links product pictures to option values. Colours, and later screen sizes, look
different in a picture; a storage size (128 GB / 256 GB) does not, so it must not appear in the
picture's menu. Today `display` is only `swatch` or `button`, and a screen size and a storage size are
both `button`, so the panel cannot tell them apart. Until this exists the menu offers colours only.

**Where:** `src/features/admin/products/components/ProductEditor.tsx` (`imageColours`) and
`ProductImages.tsx` (the picture's option menu); later the option types form
(`src/features/admin/option-types/components/OptionTypeForm.tsx`).
