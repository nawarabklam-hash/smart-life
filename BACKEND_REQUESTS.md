# Requests to the backend developer

What the web app needs from the API contract (`docs/openapi.yaml`). Each item: what, why, and where
it is used. The web app does not work around a missing item: it waits, or reads the field defensively
and says so here.

## 1. Document the keys of `AdminNotification.data`

**What:** the contract types `AdminNotification.data` as a free object (`additionalProperties: true`).
Please list its keys per `type`, as the backend sends them today (`CreateAdminNotification`):

- `order.*`: `number` (string), `customer_name` (string), `total` (Money)
- `trader.*`: `shop_name` (string), `customer_name` (string, nullable)

**Why:** the bell (SRS §6.3) shows the order number, customer and total under each notification.
Until the keys are in the contract, the web reads them defensively: a missing key is just not shown.

**Where:** `src/features/admin/notifications/schemas.ts`.

## 2. Arabic names for the dashboard's `from` / `to` in validation messages

**What:** `GET /admin/dashboard?period=custom` with `to` before `from` returns
`"يجب أن يكون to تاريخاً بعد from أو مساوياً له."`: the field names stay in English inside the
Arabic message. Please add Arabic attribute names (e.g. `from` → «تاريخ البداية», `to` → «تاريخ النهاية»).

**Why:** the panel shows the server's `message` as is (CLAUDE.md, Errors), so the owner sees English
words in the middle of an Arabic sentence.

**Where:** the sales period error on `/admin` (`src/features/admin/dashboard/screens/DashboardScreen.tsx`).

## 3. `lat` / `lng` on `POST /orders`: required or optional?

**What:** the contract lists `lat` and `lng` in `PlaceOrderRequest` without marking them required,
but the server answers `VALIDATION_FAILED` ("الحقل lat مطلوب.") when they are missing.
Please make the contract and the server agree (and, if required, add them to `required`).

**Why:** the checkout (SRS §5) will be built from the contract; a hidden required field would only
show up as an error at the last step.

**Where:** found while placing test orders for the admin panel; used later by the checkout feature.

## 4. Local Docker: `storage/logs/laravel.log` is not writable

**What:** in the local Docker setup, every error the API logs (for example a `STATE_CONFLICT` on
`POST /admin/orders/{id}/confirm`) comes back as a **500** with a PHP stack trace, because Monolog
cannot open `storage/logs/laravel.log` ("Permission denied"), instead of the documented 409 body.
Probably a file-ownership issue between the host folder and the container user.

Seen again with the order actions: `confirm`, `advance` and `cancel` on an order another admin
had just changed all return 500 instead of 409 `STATE_CONFLICT`, so the "this order was updated by
[name] a moment ago" message (SRS §5.5) never reaches the panel.

**Why:** the panel cannot test its error handling (409 and friends) against the local API, and the
500 body exposes internal paths. Production is likely fine, but worth checking the same setup there.

**Where:** local environment only (`docker compose up`).

## 5. Local Docker: product images under `/storage` return 403

**What:** the image URLs the API sends (for example `item.image.sm` in `GET /admin/orders/{id}`,
`http://localhost:8000/storage/demo/placeholder-sm.webp`) answer **403 Forbidden** for `sm`, `md`
and `lg`. Two things seen in the container (read only):

- The demo images do not exist: `storage/app/public/` is empty (no `demo/` folder), but the demo
  products point to `storage/demo/placeholder-*.webp`.
- `public/storage` does not exist, so `php artisan storage:link` has not been run in the Docker setup.
  Images the owner uploads later from the admin would not be served either.

**Why:** every product picture in the store and the admin is broken locally. The web shows a
placeholder icon when an image fails (CLAUDE.md, Images), so the problem is easy to miss.

**Where:** local environment (`docker compose up`); seen on the admin order page's item images.
