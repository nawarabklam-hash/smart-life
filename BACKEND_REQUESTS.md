# Requests to the backend developer

## 1. Links to private pictures point inside the server (bug, urgent, on production too)

**What happens:** on staging and on production, a customer sends a product request with a picture. The request arrives, but the picture
never opens in the panel. The link in `image_url`, read on staging, is:

`http://127.0.0.1:8001/api/v1/files/product-request/2?expires=...&signature=...`

**Why:** `PrivateFileService::temporaryUrl()` uses `URL::temporarySignedRoute()`, which takes the host from the request.
The storefront server calls the API on its internal address, so the link gets that address, and no browser can open it.
It works on a local copy only because both addresses are the same there.

**Affected:** everything that uses `temporaryUrl()`: pictures of product requests, Sham Cash receipts (panel and customer),
and traders' commercial register pictures. On production this can stop the staff from checking a payment receipt.

**What we need:** the link always starts with the API's public address, whatever address the API was called on.
One way, tried on a local copy:

- In `temporaryUrl()`: sign the path only, `URL::temporarySignedRoute('files.show', $expiresAt, [...], absolute: false)`,
  and put `rtrim(config('app.url'), '/')` before it.
- In `routes/api.php`: `->middleware('signed:relative')` on `files/{type}/{id}`.

Changing only the host of the link is not enough: the signature covers the host, so it would answer 403.

**On both servers:** check that `APP_URL` is the public address (`https://staging-api.smartlife.sy`,
`https://api.smartlife.sy`).

**Done when:** called on `127.0.0.1`, the API returns a link on the public address, and that link opens the picture.
A changed or expired link still answers 403. No change in the contract.
