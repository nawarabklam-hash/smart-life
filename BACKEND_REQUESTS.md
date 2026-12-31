# Requests to the backend developer

Items 1 to 7 of the last list were delivered as REQ20 (2026-12-30).

## 1. An icon for a category

The home page shows the main categories as tiles with an icon. The owner picks the icon in the panel
from a fixed list that the storefront draws, so the API only keeps its key. This is an addition.

- `icon`: string, nullable, up to 40, `^[a-z0-9-]+$` (for example `power-bank`). `null` by default.
  Please do not check it against a list: the list is ours and will grow.
- In `AdminCategoryInput` and `AdminCategory`: `catalog.manage`, create and edit, in the audit log like
  the other fields.
- In `CategorySummary`, so it is in `GET /home` (`categories`), `GET /categories` (main ones and
  children) and `category_sections`.
- Revalidation: the same tags as when the category's picture changes.

## 2. The city and the product on a customer's review

The client wants each review card to show where the customer lives and which product they bought. Both are
optional and filled by hand in the panel, like the rest of the review. This is an addition to REQ20 (4).

- `city`: string, nullable, up to 60, plain text, one version for both languages (like `name`).
- `product_id`: integer, nullable, an existing product. A deleted product leaves the review with `null`.
- In `AdminTestimonialInput`: `city` and `product_id`, `content.manage`, create and edit. The rule stays
  the same: a review needs a text or a picture, so these two alone are not enough.
- In `AdminTestimonial`: `city`, and `product` as `{ id, name, image }` or `null`, so the form can show it.
- In `Testimonial` (`GET /home`): `city`, and `product` as `{ slug, name, image }` or `null`. `name` follows
  `Accept-Language`. `null` too while the product is hidden or unpublished, so the card never links to a
  page that is not available. No price.
- Revalidation: `home` when a review changes, as now, and when a product shown on a review is renamed,
  hidden, deleted or gets another main picture.
