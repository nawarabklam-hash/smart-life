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
