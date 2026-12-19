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
