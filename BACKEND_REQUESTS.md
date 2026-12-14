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

## 4. Stock quantity per variant (owner's decision, 2026-12-14)

**What:** today a variant is only "available / not available" (`is_available`). The owner wants a real
quantity. Their rules:
1. **Who:** the owner enters and updates the quantity (`prices.manage`, like prices). Staff see it but
   cannot change it. Each change is written to the audit log.
2. **When it goes down:** when the order is **confirmed**, not when it is placed. Each item takes its
   quantity off its variant.
3. **At zero:** the variant becomes "not available" by itself (the same `is_available=false` the store
   already understands). When the owner adds stock again, it becomes available again.
4. **Cancelled order:** if it had already been confirmed, the quantities go back to the variants (and a
   variant that was at zero becomes available again).

Contract changes we need:
- `AdminVariant` and `AdminVariantUpdate`: `stock_qty` (integer ≥ 0, nullable). `null` = not tracked,
  like today, so existing products keep working until the owner fills them in.
- `AdminProductListItem`: the quantity for the list. One number for a single-variant product
  (`stock_qty`), and for several variants their total, or say what you suggest.
- Never sent to the store or to customers (only available / not available, as today).

5. **Not enough stock:** confirming an order that asks for more than a variant has left is
   **refused**, with its own error code and `details` saying which items are short (for the order
   page to show). Nothing is taken off in that case.
6. **Bank transfer:** the order counts as confirmed (and the stock goes down) **when its receipt is
   approved**.

**Why:** the owner wants the products list to show the real count: "نفد" at 0 (red), "n قطع" from 1 to 4
(amber), the number otherwise.

**Where:** `src/features/admin/products/components/ProductRowParts.tsx` (stock column) and the product's
variants table.

## 5. Products list: filtering by a parent category returns nothing

**What:** in `GET /admin/categories` a parent's `products_count` adds up its children
(`CategoryService.php:172`): "موبايلات" shows 11 (iPhone 5 + Samsung 5 + Xiaomi 1). But
`GET /admin/products?category_id=1` returns 0, because the filter matches the exact category only
(`ProductService.php:115`, `where('category_id', ...)`), and products always sit in a leaf category.

Please make `category_id` on `/admin/products` include the children of a parent category, so it
matches the count, and write it in the contract. A leaf category stays as today.

**Why:** the owner picks "موبايلات" in the products filter (or clicks its count on the categories page)
and gets "no products" while it has 11.

**Where:** `src/features/admin/products/components/ProductsFilters.tsx` and the product count link in
`src/features/admin/categories/components/CategoryTree.tsx`.

## 6. Category: how many products follow its wholesale percentage

**What:** in `AdminCategory`, a count of the category's products whose wholesale price comes from the
category's percentage: no manual `wholesale_price` on their variants and not `wholesale_excluded`
(for a parent: its children's products too, as `products_count` does). For example
`wholesale_from_pct_count` (integer), owner only (`prices.manage`) like the wholesale fields.

**Why:** when the owner changes a category's wholesale %, the form asks first. The owner wants the
question to say how many products it touches: "رح يتغيّر سعر الجملة لـ n منتج. متأكد؟". Today the
dialog says "every product of the category without its own wholesale price", without a number.

**Where:** `src/features/admin/categories/components/CategoryForm.tsx` (the confirm dialog).

## 7. Option type: how many products use it

**What:** in `AdminOptionType` (`GET /admin/option-types`), a `products_count`: the number of
**distinct** products with a variant using any value of the type. Adding up the values'
`products_count` counts a product twice when it has two values of the type (black and white), so the
web app cannot compute it.

**Why:** the owner wants each card on the option types page to say "مستخدم بـ n منتج", or
"غير مستخدم" when it is 0.

**Where:** `src/features/admin/option-types/components/OptionTypesList.tsx`.

## 8. Option type: a unit, with number values

**What:** an optional `unit` on `AdminOptionType` / `AdminOptionTypeInput` (for example `GB`, `TB`,
`إنش`, `متر`, `MP`), max length to agree. When a type has a unit:
- its values are **numbers only** (`name_ar` like `128`, `2.5`), with 422 `VALIDATION_FAILED` under
  `name_ar` otherwise;
- the store and the admin show a value as "{number} {unit}". Some units are joined without a space
  (`128GB`, `1TB`), others with one (`55 إنش`): a setting per unit, or a flag on the type, as you prefer;
- the API returns the value's display text ready to show (for example `label`), so the web app never
  joins number and unit itself.

Plus a **migration** for the types that exist: suggest the unit from the current values (today
"السعة" has `128GB`, `256GB`, `512GB`, `1t`; "المقاس" has `43 إنش`, `55 إنش`) without changing what
the store shows today. A value that does not fit (like `1t`) stays as it is and is listed for the
owner to fix.

**Why:** the owner wants the unit typed once on the type, and each value to be a plain number, so the
values stay consistent (no `1t` next to `512GB`). The type form gets a "الوحدة" field
(«مثلاً: GB، إنش، متر»), and the cards show the unit with each value.

**Where:** `src/features/admin/option-types/components/OptionTypeForm.tsx`, `ValueChips.tsx`
(number check) and `OptionTypesList.tsx`.

## 9. Coupons list: the total discount given

**What:** in `Coupon` (`GET /admin/coupons` and `GET /admin/coupons/{id}`), a `discount_total` (Money):
the sum of `discount_total` of the coupon's uses whose orders are **confirmed** (not cancelled or
returned), already rounded, like the other Money fields.

**Why:** the owner wants an "إجمالي الخصم" column in the coupons list, to see what each coupon cost.
The web app never adds up money, and it cannot tell confirmed orders from the list anyway.

**Where:** `src/features/admin/coupons/components/CouponsTable.tsx`.

## 10. Coupon code: check if a code is taken while typing

**What:** a light check, for example `GET /admin/coupons/code-available?code=RAMADAN10&except={id}`
returning `{ "available": true }` (case does not matter, as the codes are stored in capitals).
`except` leaves out the coupon being edited.

**Why:** the owner wants the coupon form to say "الرمز مستخدم" as soon as the code is typed, not only
after "save" (today the 422 on save already refuses a taken code: that stays the final check).

**Where:** `src/features/admin/coupons/components/CouponForm.tsx`.

## 11. Coupons: a fixed amount, and a cap on a percentage

**What:** today a coupon is a percentage only (`pct`, 1 to 90, SRS §5.3). The owner wants:
- a discount type: `type: pct | fixed`; with `fixed`, an `amount` (Money) in USD;
- for `pct`, an optional `max_discount` (Money, nullable): the discount never goes above it.

The server computes and rounds the discount as it does today, and returns these fields in `Coupon`
and `CouponUsage`. Please say how `fixed` works with a category coupon (on the matching products
only, never more than their total?) and with `min_subtotal`.

**Why:** the owner's coupon form gets a "نسبة ٪ / مبلغ ثابت $" switch and an "أقصى خصم ($)" field,
and the summary card reads for example "خصم 10٪ (حتى $20)". This changes the business rule in
SRS §5.3, which is the owner's decision.

**Where:** `src/features/admin/coupons/components/CouponForm.tsx`, `schemas.ts`, the coupons list
and, later, the store's cart.

## 12. Coupons: retail only, or retail and wholesale

**What:** a field on `CouponInput` / `Coupon`, for example `applies_to: retail | all` (default
`retail`, today's rule).

**Why:** today a coupon applies only to retail-priced products with no `compare_at_price`. The owner
wants to choose, per coupon, "المفرق فقط" or "المفرق والجملة". Please say what happens with a
wholesale order (is the coupon applied to the wholesale prices?). This changes the business rule in
SRS §5.3, which is the owner's decision.

**Where:** `src/features/admin/coupons/components/CouponForm.tsx` ("النطاق" group).

## 13. Banners: alt text for the pictures

**What:** two optional fields on `AdminBannerInput` / `AdminBanner`: `alt_ar` and `alt_en` (string,
nullable, up to 255), and the one for the request's language in the store's `Banner`
(`GET /home`) as `alt`.

**Why:** the owner wants a "نص بديل للصورة (alt)" field in Arabic and English in the banner form.
A screen reader reads it, and Google uses it for the picture (SRS §7.3, SEO). Today the store has
nothing to put in the image's `alt`.

**Where:** `src/features/admin/banners/components/BannerForm.tsx`, and the store's home banner.

## 14. Banners: a schedule (show from / until)

**What:** two optional fields on `AdminBannerInput` / `AdminBanner`: `starts_at` and `ends_at`
(date-time, nullable, Damascus time like the coupons' dates). `GET /home` returns only the banners
that are active **and** inside their dates, so a banner shows and hides by itself. `ends_at` must be
after `starts_at` (422 otherwise). The home cache must be refreshed at those times too (the
`home` tag sent to our `/api/revalidate`), or the banner shows late.

**Why:** the owner wants a "الجدولة" card in the banner form (from / until, optional), and in the
banners list a badge "مجدول من {date}" before it starts and "منتهي" after it ends, next to
"مفعّل" / "موقوف".

**Where:** `src/features/admin/banners/components/BannerForm.tsx`, `BannersList.tsx`.

## 15. Static pages: shown or hidden, and only filled pages in the footer

**What:**
- an `is_visible` boolean on `AdminPageInput` / `AdminPage`;
- it turns on by itself **once**, on the first save that has Arabic content (for `contact`: the first
  time the store has a phone or WhatsApp number). After that only the admin changes it;
- the store gets only pages that are visible **and** have content: a list for the footer (for example
  `pages: [{ key, title }]` in `GET /settings/public`, by language), the same rule in the sitemap, and
  `GET /pages/{key}` returns 404 for a hidden or empty page.

**Why:** the owner wants a "ظاهرة بأسفل المتجر" switch per page, and an empty page must not show in the
footer. Today every page is served, even empty, and the web app cannot hide one.

**Where:** `src/features/admin/pages/components/PageSide.tsx` (status card), the pages list, and the
store footer.

## 16. Static pages: who saved last

**What:** `updated_by: { id, name } | null` on `AdminPage` (the staff member or owner of the last save).

**Why:** the owner wants "آخر تعديل {date} · {name}" in the pages list and the editor.

**Where:** `src/features/admin/pages/screens/PagesScreen.tsx`, `components/PageSide.tsx`.

## 17. "About us": one picture

**What:** on the `about` page only, `image_path` (string, nullable, from `POST /admin/uploads` with a new
purpose `page`) in `AdminPageInput`, the picture (`Image`) in `AdminPage`, and in the store's
`StaticPage` as `image` (nullable).

**Why:** the owner wants an optional "صورة الصفحة" (the shop or the team) above the text, wide (16:4).

**Where:** `src/features/admin/pages/components/PageForm.tsx`, and the store's about page.

## 18. Warranty and terms: show "last updated" to the customer

**What:** a `show_updated_at` boolean on `AdminPageInput` / `AdminPage` (default `true`), and in the
store's `StaticPage` an `updated_at` (date-time) that is set only when that switch is on.

**Why:** the owner wants the warranty and terms pages to print "آخر تحديث" with the date at the bottom,
with a switch to hide it.

**Where:** `src/features/admin/pages/components/PageSide.tsx`, and the store's page.

## 19. Store contact: working hours and a Google Maps link

**What:** in `StoreSettings` (and the store's `PublicSettings.store`): `hours_ar`, `hours_en` (text,
nullable, up to 255) and `map_url` (https link to Google Maps, nullable, up to 500).

**Why:** the owner wants "ساعات العمل" and a "رابط غوغل ماب" in the contact page's contact card, shown in
the store footer and the contact page. The owner prefers a link to the `map` latitude and longitude
(easier to copy from Google Maps). Please say whether `map` stays or is replaced.

**Where:** `src/features/admin/pages/components/PageForm.tsx` (contact card), the store footer.

## 20. Governorates: delivery fee and delivery time

**What:** on `AdminGovernorate` and in the `PATCH /admin/governorates/{id}` body: `delivery_fee` (Money,
USD, nullable), `delivery_days_min` and `delivery_days_max` (integer, nullable, min ≤ max). No default
values: empty means "not set yet". The store's governorates list (checkout) returns them too.

**Why:** the owner wants the fee and the time ("1 يوم", "1–2 يوم") in the locations list, editable in the
row and on the governorate page, with an orange "حدّد الأجور" when it is missing.

**Where:** `src/features/admin/locations/components/GovernoratesList.tsx`, `screens/GovernorateScreen.tsx`.

## 21. Orders: the delivery fee in the order and its total

**What:** this changes a business rule (today the delivery fee is agreed by phone and not in the
total), the owner's decision:
- when an order is created, the governorate's `delivery_fee` is copied onto the order (`delivery_fee`,
  Money, nullable, with `delivery_fee_syp`), so a later change of the fee does not change old orders;
- the order's `total` includes it when it is set; when the governorate has no fee, `delivery_fee` is
  null and the total does not include it (the store says "أجور التوصيل بتتأكد معك بالتلفون");
- the checkout summary (`POST` preview or the cart response) returns the fee and the time for the
  chosen governorate, so the store shows "أجور التوصيل: $X · المدة: …" and the total with it;
- the admin order detail and the delivery sheet get `delivery_fee` (USD and SYP), and the amount to
  collect includes it. Old orders keep `delivery_fee: null`.

**Why:** the owner wants the fee shown at checkout and added to the total, and printed on the delivery
sheet. Prices and totals are computed only on the server.

**Where:** the store's checkout, `src/features/admin/orders/` (detail and print screens).

## 22. Districts customers typed: merge, ignore, and link the orders

**What:**
- grouping in `GET /admin/districts/custom` by governorate and the text after cleaning: trim, single
  spaces, أ/إ/آ → ا, ة → ه, and "ال" at the start of a word ignored (for comparing only);
- "add" (`POST /admin/districts` from a typed text) also links the orders that typed it to the new
  district;
- "merge": for example `POST /admin/districts/{id}/merge` with `{ text }`: links those orders to the
  existing district and keeps the text as an alias, so the next order that types it is matched
  automatically;
- "ignore": for example `POST /admin/districts/custom/ignore` with `{ governorate_id, text }`, hides it
  from the list, and `GET /admin/districts/custom?ignored=1` lists the ignored ones (with a way to undo).

**Why:** the owner wants each typed district to be added, merged into an existing one ("مزة" →
"المزة"), or ignored. The web app already shows "شكله نفس «المزة» الموجود" when a text looks like an
existing district; the merge and ignore buttons wait for this.

**Where:** `src/features/admin/locations/components/CustomDistricts.tsx`.

## 23. Staff: change the email of a waiting invite

**What:** `PATCH /admin/staff/{id}` with `{ email }` (and `name`), allowed only while the account has no
password yet (`has_password: false`); otherwise 409 STATE_CONFLICT. Changing the email ends the old
invite link and sends a new one to the new address. Audit: `staff.email_changed` with before / after.

**Why:** the owner sometimes types the email wrong (`ali@gmail.vom`). Today the only way out is to
disable the account and add a new one, which leaves a dead account in the list.

**Where:** `src/features/admin/staff/components/StaffRowActions.tsx` ("تعديل البريد").

## 24. Staff: cancel a waiting invite

**What:** `DELETE /admin/staff/{id}`, allowed only while the account has never set a password and never
signed in (it has no audit history as an actor); otherwise 409 STATE_CONFLICT. It deletes the account
and ends its invite link. Audit: `staff.invite_cancelled` (subject name and email kept in `before`).

**Why:** an invite sent by mistake should go away without leaving a "disabled" account behind. Staff
who worked are still never deleted (SRS §4.5).

**Where:** `StaffRowActions.tsx` ("إلغاء الدعوة", with a confirm).

## 25. Staff: when the invite was sent

**What:** in `StaffMember`, `invite_sent_at` (date-time, nullable: null once the password is set),
updated by `resend-invite`, and if easy `invite_expires_at` (sent + 48 hours).

**Why:** the waiting row shows "انبعتت الدعوة منذ يومين", and the owner can see an expired link and send
it again.

**Where:** `src/features/admin/staff/components/StaffRow.tsx`.

## 26. Staff: copy the invite link

**What:** for example `POST /admin/staff/{id}/invite-link`, owner only (`staff.manage`), only while no
password is set: makes a new set-password link (48 hours, ends the old one) and returns
`{ url, expires_at }` without sending an email. Audit: `staff.invite_link_copied`.

**Why:** the owner wants to send the link on WhatsApp when the email does not arrive. Note: the link
lets whoever holds it set the account's password, so it must never be listed in `GET /admin/staff`;
it is made on demand, owner only, and logged.

**Where:** `StaffRowActions.tsx` ("نسخ رابط الدعوة").
