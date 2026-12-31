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
