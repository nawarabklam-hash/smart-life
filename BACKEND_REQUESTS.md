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
