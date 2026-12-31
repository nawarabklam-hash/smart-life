# Requests to the backend developer

## 1. Search rate limit for server-rendered results

Please give the storefront server a separate rate limit for `GET /search` and
`GET /search/facets`. Document how the server should identify itself and the
applicable limits in `docs/openapi.yaml`. Keep any secret out of the contract.

The storefront renders and caches results for `/search?q=` on the server.
Cache misses from all visitors currently share one IP allowance of 60 requests
per minute per endpoint. When that allowance runs out, other visitors see a
429 response even on their first search.

Keep the existing limits for direct visitor requests and search suggestions.
Please verify that the storefront can serve more than 60 distinct searches in
one minute while the normal visitor limit still applies.

The storefront is ready for it: once `STOREFRONT_KEY` is set on its server, every server-side
request it makes to the API carries the header `X-Storefront-Key: <key>`. Suggested rule: a
request with the right key (compared in constant time) gets its own, higher allowance on these two
endpoints. A wrong or missing key keeps the normal per-IP limit, never an error.

## 2. Announcement bar settings

The owner wants a moving announcement bar at the top of the store, managed from the panel with no
code change. The bar and its panel page are already built against the exact shape below, so please
keep these names. If something must differ, tell us before you build it.

### Admin: `GET` and `PUT /admin/settings/announcement`

- Ability: `settings.manage` (the owner only), like the other settings groups.
- `PUT` replaces the whole group and returns the saved values. Errors: 401, 403, 422.
- `GET` before the first save returns the defaults below, with `is_active: false`.

| Field | Type and rules | Default |
|---|---|---|
| `is_active` | boolean | `false` |
| `messages` | array, 0 to 10, shown in the array's order | one message, below |
| `messages[].text_ar` | required, plain text, 1 to 200 characters | |
| `messages[].text_en` | nullable, plain text, up to 200 | `null` |
| `messages[].link` | nullable, up to 500, rule below | `null` |
| `badge_visible` | boolean | `true` |
| `badge_ar` | plain text, up to 30, required when `badge_visible` is true | `عروض حصرية` |
| `badge_en` | nullable, plain text, up to 30 | `Exclusive offers` |
| `background_color` | `#RRGGBB` | `#0167A0` |
| `text_color` | `#RRGGBB` | `#FFFFFF` |
| `speed` | integer, 10 to 100 (pixels per second) | `24` |
| `gap` | integer, 20 to 300 (pixels between messages) | `70` |
| `direction` | `to_right` or `to_left`, as seen in the Arabic store (English is mirrored) | `to_right` |
| `pause_on_hover` | boolean | `true` |
| `closable` | boolean | `true` |
| `starts_at`, `ends_at` | nullable date-time, the same rules as the home banners | `null` |

Default message: `احصل على توصيل 5 منتجات بنفس تكلفة توصيل منتج واحد فقط! ضمن فاتورة واحدة!`

- **Plain text:** a value containing an HTML tag is a 422, like the Sham Cash instructions.
- **Link rule:** either a path inside the store (starts with exactly one `/`) or an `http://` or
  `https://` address. No spaces, line breaks or backslashes. Everything else (`javascript:`,
  `data:`, `//host`) is a 422.
- **422 keys** for a message name its place: `messages.0.text_ar`, `messages.2.link`.

### Public: `announcement` in `GET /settings/public`

`null` when the bar is off, outside its dates, or has no message in the request's language.
Otherwise:

```json
{
  "version": "5f2c9a",
  "messages": [{ "text": "...", "link": "/c/mobiles" }],
  "badge": "عروض حصرية",
  "background_color": "#0167A0",
  "text_color": "#FFFFFF",
  "speed": 24,
  "gap": 70,
  "direction": "to_right",
  "pause_on_hover": true,
  "closable": true
}
```

- `text` and `badge` are in the language of `Accept-Language`. A message without `text_en` is left
  out in English, never replaced by its Arabic text. `badge` is `null` when it is hidden or has no
  text in that language.
- `version` is the same in both languages. It changes only when the messages change (a text, a
  link, their order, one added or removed), not when a colour or the speed does. A visitor who
  closed the bar does not see it again until it changes.

### Also

- Saving sends the `settings` revalidation tag. So do the start and the end date, within a minute,
  as `home` does for scheduled banners.
- Audit log: `settings.announcement_updated`, like the other settings groups.
- Please update `docs/openapi.yaml`, with `AnnouncementSettings` as the admin schema's name and
  `PublicAnnouncement` as the public one's.

## 3. Offers, and a section per category on the home page

The owner wants an "Offers" section in the store, chosen by hand per product, and the home page
divided into sections: banners, offers, featured, one section per main category, brands, latest.
Everything here is an addition: no existing field changes. We build our side against these names.

### Admin: `is_offer` on a product

- Boolean, default `false`, in `AdminProduct`, `AdminProductDetail` and `AdminProductInput`. The
  same rules as `is_featured`: `products.manage`, create and edit, audit log, copied by "duplicate"
  only if `is_featured` is.
- An offer stays in its own category, brand, search and every other list. The mark only adds it to
  the offers.
- It is independent of `compare_at_price`: no 422 when there is no price before discount (the panel
  warns about it).

### Public: `GET /home`, two new fields

- `offers`: `ProductCard[]`, at most 12. Visible, publishable and available products with
  `is_offer`, newest `id` first. Empty array when there are none.
- `category_sections`: one entry per category in `categories`, in the same order:

```json
[{ "category": { "id": 3, "slug": "watches", "name": "ساعات ذكية", "image": null }, "products": [] }]
```

  - `category` is a `CategorySummary`, `products` is `ProductCard[]`, at most 6: visible,
    publishable and available, from the category and its visible children, newest `published_at` first.
  - A category with no such product is left out.
  - Please load the products of all categories in one or two queries, not one per category.
- Prices follow the token, like `featured`: an approved trader gets wholesale prices.

### Public: `offers=1` on `GET /products` and `GET /products/facets`

Only products with `is_offer`. It combines with the other filters, the sort and the pages, like
`available=1`. We need it for the page with all the offers.

### Revalidation

- Send `home` when `is_offer` changes.
- Products shown in `offers` and `category_sections` count as home products (`homeProductIds`), and
  `home` is also sent when a product moves to another category or a category changes its place,
  parent or visibility.

## 4. Customer reviews (testimonials) on the home page

The owner adds reviews by hand in the panel (a picture, usually a screenshot of a chat, or a text, or
both), and the store shows them at the end of the home page. Visitors cannot write reviews. We call
them `testimonials`, so they are not confused with product reviews. Everything here is an addition.
The endpoints work like the banners'.

### Admin (`content.manage`)

| Endpoint | Answer |
|---|---|
| `GET /admin/testimonials` | `{ data: AdminTestimonial[] }`, all of them, in the saved order |
| `POST /admin/testimonials` | 201, `AdminTestimonial`. A new one goes first |
| `PUT /admin/testimonials/sort` | `SortRequest`, 204 |
| `PATCH /admin/testimonials/{id}` | any subset of the fields, `AdminTestimonial` |
| `DELETE /admin/testimonials/{id}` | 204, and its picture is deleted |

`AdminTestimonialInput`:

| Field | Rules |
|---|---|
| `name` | string, nullable, up to 60. The customer's name as the owner wants it shown |
| `text` | string, nullable, up to 600. Plain text, line breaks kept, never HTML |
| `image_path` | string, nullable, from `/admin/uploads` with the new `purpose=testimonial` |
| `is_active` | boolean, default `true` |

- A review needs a text or a picture. With neither (after a PATCH is applied too): 422 on `text`.
- One version for both languages: a review stays as the customer wrote it.
- `AdminTestimonial` = the input's fields, plus `id`, `sort` and `image: Image | null`.
- Pictures can be tall (phone screenshots): please resize by width only, never crop, and fill
  `width` and `height`.
- Audit log: `testimonial.created`, `updated`, `deleted`, `sorted`, type `content`.

### Public: `testimonials` in `GET /home`

The active ones in the saved order, at most 20. Empty array when there are none.

```json
[{ "id": 4, "name": "أحمد", "text": "وصلني الطلب بيوم واحد، شكراً", "image": null }]
```

`name`, `text` and `image` (`Image`) are nullable; at least one of `text` and `image` is set.

### Revalidation

Send `home` on create, update, delete and sort.

## 5. Product requests: a customer asks for a product we do not have

A signed-in customer (or trader) who does not find a product sends its picture or its name, and the
store's staff see the request in the panel and contact the customer. Everything here is an addition.

### Store: `POST /product-requests` (store token required)

`multipart/form-data`.

| Field | Rules |
|---|---|
| `image` | file, optional. JPEG, PNG or WebP, up to 5 MB, the same checks as the payment receipt |
| `description` | string, optional, up to 500. Plain text |
| `phone` | the same rule as `POST /me/trader-application`: required only when the account has none, and then saved on the account |

- It needs a picture or a description. With neither: 422 on `description`.
- Answer: 201, `{ "data": { "id": 12 } }`. No token: 401. A blocked account is refused as elsewhere.
- Limit: 5 per day per account, then 429 `TOO_MANY_REQUESTS`.
- The picture is **private**, like the receipts (`PrivateFileService`): re-encoded so no location data
  stays in it, and never under a public URL.

### Admin (`orders.manage`)

| Endpoint | Answer |
|---|---|
| `GET /admin/product-requests` | `{ data: AdminProductRequest[], meta }`, newest first |
| `PATCH /admin/product-requests/{id}` | body `{ status }`, `AdminProductRequest` |
| `DELETE /admin/product-requests/{id}` | 204, and its picture is deleted |

- List parameters: `status`, `q` (customer name, phone, description), `page`, `per_page`.
- `meta` has `status_counts` (`{ new, available, declined }`, for the same `q`), like the traders' list.

`AdminProductRequest`:

| Field | Meaning |
|---|---|
| `id`, `created_at` | |
| `description` | nullable |
| `image_url` | signed URL for 5 minutes, like the trader's `cr_image_url`; `null` without a picture |
| `customer` | `{ id, name, phone }`, the account's current name and phone |
| `status` | `new` (default), `available` (we got it), `declined` (we cannot get it). Any change is allowed |

- Notification: new type `product_request.created`, `subject_type` `product_request`, `data`:
  `customer_name`. For users with `orders.manage`.
- Dashboard: `pending.product_requests`, the number of `new` requests, for the sidebar's badge.
- Audit log: `product_request.updated` and `product_request.deleted`.

## 6. An optional video link on a product

The owner can add a link to a video about a product (YouTube, for example), and the product page shows
a "Watch the video" button that opens it. Everything here is an addition.

- `video_url`: string, nullable, up to 255, an `https` URL (the same rule as a banner's free link: any
  site, not only YouTube). Optional: empty is `null`, and it is never a condition for publishing.
- In `AdminProductInput` and `AdminProductDetail`: `products.manage`, create and edit, in the audit log
  like `model_number`, copied by "duplicate" like the other fields.
- In `ProductDetail` (`GET /products/{slug}`): `video_url`, nullable. One link for both languages. Not
  needed in `ProductCard`.
- Revalidation: `product:{id}` when it changes, like the other fields of the product.

## 7. Best sellers: a section on the home page, and a page with all of them

Chosen by the server from the real orders, never by hand. Everything here is an addition.

**What counts:** the quantity sold per product in the last 90 days, by the order's date, in orders that
are `CONFIRMED` or later (`CustomerService::CONFIRMED_STATUSES`, as in the dashboard's `top_products`;
cancelled orders never count). Retail and wholesale orders count alike. Highest quantity first, then
the newest `id`.

### Public: `best_sellers` in `GET /home`

- `ProductCard[]`, at most 12: visible, publishable and available products.
- **Empty array while fewer than 4 products qualify**: a new store does not show a section of one or two.
- Prices follow the token, like `featured`. Never send the quantity sold: it is private.

### Public: `best_sellers=1` on `GET /products` and `GET /products/facets`

- Only products sold in those 90 days. It combines with the other filters and the pages, like
  `available=1`.
- The order is the best sellers' order when no `sort` is sent; `newest`, `price_asc` and `price_desc`
  work as usual.

### Freshness

- No revalidation when an order changes: the home page is read again every 10 minutes. The ranking may
  be cached on the server for up to an hour, if the query needs it.
- Products shown in `best_sellers` count as home products (`homeProductIds`).
