# Smart Life — Web (`smart-life-web`)

@AGENTS.md

Online store for consumer electronics, with retail customers and approved wholesale traders.
The UI is bilingual: Arabic (default, RTL) and English (LTR). Code, comments and commits are English.

**One Next.js app, one repo, at the repo root:** the storefront (`/ar`, `/en`) and the admin panel
(`/admin`) live in the same app. This is the owner's decision and overrides TD decision 03
(which describes the admin as a separate app). See "Admin panel" below.

**Source of truth:** the SRS v1.1 and the Technical Design v1.1 (TD). Cite the section when you rely
on one: `SRS §2.7`, `TD §8.2`. Both PDFs are in `docs/`. Where the owner has decided otherwise in this
file, this file wins over the TD.
**`docs/` is private: never commit it, never remove it from `.gitignore`.**
`openapi.yaml` and the generated `src/lib/api/schema.d.ts` are committed, so the server can build
(owner's decision, 2026-12-24; this repo is to be private). Always commit the two together.
Never paste the content of any of these into a public place.

- **Business behavior** (prices, stock, cart, checkout, who sees what, texts shown to customers,
  routes and URLs): follows the docs. If the docs do not decide it, say so and ask the owner.
- **Technical helpers the docs do not mention** (a component, a custom hook, a util, dev tooling,
  a better pattern): allowed. Propose it with one sentence on why it helps, then do it.
  It must not contradict the docs or the API contract.
- **New things the customer sees** that are not in the docs (a new page, section or feature):
  propose to the owner first, and build only after the owner agrees.

**API contract:** the backend's `openapi.yaml`, copied to `openapi.yaml` at the repo root.
**Rule:** never change or assume an endpoint, field or error code that is not in the contract.
**Missing endpoint, field or contract detail:** add it to `BACKEND_REQUESTS.md` (sent to the backend
developer) and wait. Never work around it.

## Rule zero: be strict, no flattery

The owner of this repo is learning. If a request is technically wrong, or hurts performance,
security, SEO or maintainability, **say so clearly before doing it**, explain why in simple terms,
and propose the better option. Do not agree to be polite. Do not silently do something you think is
wrong. If the owner still decides otherwise after hearing the risk, do it and note the risk in the PR.

## Working with the owner

- A beginner: explain every new concept in one simple sentence. Talk in Arabic (Levantine).
- Small steps. Give exact commands to copy, and say what each command does.
- The owner's machine: Windows, **cmd.exe** (not PowerShell), Node 26, Git and Docker (Docker is only
  for the backend). No PHP. The app runs with Node directly: `npm` commands from the repo root.
- One feature per branch and pull request. The owner tests it locally, then merges. Never merge for them.
- Lead with the result. Keep messages short.

## The backend

A separate Laravel API, in another repository, written by another developer. Read it, never change it.
REST under `/api/v1`, Sanctum tokens. Locally it runs in Docker at http://localhost:8000.
When its contract changes: copy the backend's new `docs/openapi.yaml` over our root `openapi.yaml`
and run `npm run gen:api`.

## Tech stack

| Area | Choice | Notes |
|---|---|---|
| Framework | Next.js 16 (App Router) + TypeScript strict | Server Components for the catalog (TD decisions 03, 05) |
| Styling | Tailwind CSS v4 | design tokens in `@theme`, `src/styles/globals.css` (TD 04) |
| UI primitives | Base UI | store: imported **only** inside `components/ui`. Admin: shadcn (on Base UI) in `components/admin/ui` |
| Icons | Lucide (`lucide-react`) | added when the first icon is needed |
| i18n | next-intl, `/ar` and `/en` routes | TD 07. Language read with `next/root-params` |
| Server data | native `fetch` in Server Components | Cache Components: `"use cache"` + `cacheLife` + `cacheTag` (owner's decision, replaces TD §8.2's `next: { tags, revalidate }`) |
| Client data | TanStack Query | client components only (TD 05) |
| Forms | react-hook-form + zod | TD 06 |
| API types | openapi-typescript | generated from `openapi.yaml` |
| Auth | Sanctum token in an httpOnly cookie, via our BFF routes | TD 09. No auth SaaS |
| Compiler | React Compiler | no manual `useMemo` / `useCallback` / `memo` |

**Why `fetch` and not axios:** `fetch` is built into Node and the browser (no extra bundle), Next
deduplicates it within a request, and it keeps one way of calling the API and one `ApiError`
everywhere. What axios gives
(base URL, interceptors, timeout, JSON, throwing on errors) lives in our own wrapper:
`lib/api/server.ts` and `lib/api/client.ts` (`AbortSignal.timeout` for timeouts).
The same applies to the admin panel. One exception: `clientUpload` in `lib/api/client.ts` uses
XMLHttpRequest, because `fetch` cannot report upload progress (product images).

## Rendering and caching (TD §1.2, §8.2, with Cache Components)

`cacheComponents: true` is on (owner's decision). **Nothing is cached unless we say so**: data is
fetched per request by default, and we opt in with `"use cache"`. Read
`node_modules/next/dist/docs/app/api-reference/directives/use-cache.md` before writing a cached service.

- **Catalog pages** (home, category, brand, product, search) are Server Components. Their public
  (retail) data comes from service functions marked `"use cache"`, with `cacheLife` of 10 minutes
  (TD's `revalidate: 600`) and `cacheTag`: `home`, `category:{id}`, `brand:{id}`, `product:{id}`,
  `page:{key}`, `settings`. These functions call the API **without a token**, so the server returns
  retail prices only. A `"use cache"` function never reads cookies or headers: everything it needs
  comes in as arguments (e.g. the locale).
- **Wholesale prices never enter the cache.** An approved trader gets the `sl_tier=wholesale` cookie
  (set by the BFF at login, not secret). For them, data is fetched **outside** any `"use cache"`
  scope, per request, with their token. The cookie only decides which path is used; prices always
  come from the server. A function that sends a token must never be marked `"use cache"`.
- **The backend revalidates** by calling our `/api/revalidate` with tags and a shared secret, which
  calls `revalidateTag` for each tag.
- **Uncached server data goes inside `<Suspense>`.** With Cache Components, a component that awaits
  uncached data (a trader's prices, anything per request) must sit inside a `<Suspense>` boundary
  (or a route `loading.tsx`), otherwise `npm run build` fails with "uncached or runtime data during
  prerendering". The cached part of the page renders first; the per-request part streams in.
- **Client components** (cart, account, search suggestions) never call the API directly: they call
  our BFF at `/api/proxy/...`, which adds the token from the httpOnly cookie.

## Commands

Run from the repo root (cmd.exe):

```
npm run dev          :: run the store at http://localhost:3000
npm run typecheck    :: TypeScript (script: tsc --noEmit)
npm run lint         :: ESLint
npm run gen:api      :: regenerate src/lib/api/schema.d.ts (script: openapi-typescript openapi.yaml -o src/lib/api/schema.d.ts)
```

Settings live in `.env.local` (template: `.env.example`). Never commit `.env.local`.

## Project structure (feature-based)

```
smart-life-web/                        # the Next.js app (store + admin)
├── CLAUDE.md                          # this file
├── BACKEND_REQUESTS.md                # what we need from the backend developer
├── docs/                              # SRS and TD PDFs (private, git-ignored)
├── openapi.yaml                       # copy of the backend contract (committed, never edit by hand)
└── src/
    ├── app/                           # routes only. Pages are thin: they render a screen from features
    │   ├── [locale]/                  # STOREFRONT: /ar and /en
    │   │   ├── layout.tsx             # <html lang dir>, providers, header
    │   │   ├── page.tsx               # home
    │   │   ├── c/[slug]/  b/[slug]/  p/[slug]/  search/
    │   │   └── error.tsx  not-found.tsx  loading.tsx
    │   ├── admin/                     # ADMIN PANEL: /admin (Arabic, protected, never indexed)
    │   │   ├── layout.tsx             # admin root layout: <html lang="ar" dir="rtl">, noindex
    │   │   ├── login/                 # /admin/login (public)
    │   │   └── (panel)/               # everything else: layout checks the session on the server
    │   │       ├── layout.tsx         # sidebar shell
    │   │       └── page.tsx           # /admin (dashboard)
    │   ├── api/proxy/[...path]/       # BFF: browser -> API
    │   ├── robots.ts                  # disallows /admin
    │   └── providers.tsx              # TanStack Query
    ├── features/                      # one folder per feature
    │   ├── admin/                     # admin features live under here (admin/products, admin/orders...)
    │   └── <feature>/
    │       ├── screens/           # page-level Server Components
    │       ├── components/        # the feature's own components
    │       ├── services.ts        # server-only API calls (import "server-only")
    │       ├── hooks.ts           # TanStack Query hooks for client components
    │       ├── keys.ts            # query keys
    │       ├── schemas.ts         # zod (forms)
    │       └── metadata.ts        # generateMetadata helpers
    ├── components/
    │   ├── ui/                    # reusable primitives: buttons, chips, image, breadcrumbs...
    │   ├── layout/                # header, footer, language switch
    │   ├── product/               # product card, grid, price (used by several features)
    │   └── listing/               # product list with filters, sort, pages
    ├── hooks/                     # reusable custom hooks (debounce, click outside...)
    ├── lib/
    │   ├── api/
    │   │   ├── server.ts          # server fetch with cache tags
    │   │   ├── client.ts          # browser fetch to the BFF
    │   │   ├── errors.ts          # ApiError
    │   │   ├── schema.d.ts        # GENERATED, never edit
    │   │   └── types.ts           # short aliases over schema.d.ts
    │   ├── env.ts                 # validated env variables
    │   ├── format.ts              # money and other display formatting
    │   ├── links.ts               # route builders
    │   ├── listing.ts             # filter / sort / page URL helpers
    │   └── seo.ts
    ├── i18n/                      # next-intl routing
    ├── messages/ar.json en.json   # every UI string
    ├── styles/globals.css         # Tailwind + @theme tokens
    └── proxy.ts                   # locale redirect (Next 16 name for middleware.ts)
```

Store routes follow TD §8.1. Do not invent new routes. Added by the owner: `/offers` (2026-12-30), every
product marked "offer" in the panel. An offer always stays in its own category too.
`/best-sellers` (2026-12-30): sold most in the last 90 days, ranked by the server from confirmed orders, never by hand.
`/account/product-request` (2026-12-30): a signed-in customer asks for a missing product, `product-requests` in the API
and `/admin/product-requests` (`orders.manage`). Its entry is `ProductRequestCard`: end of the home, empty search.

## Admin panel (`/admin`)

Same app as the store, owner's decision (overrides TD 03). Two rules are not negotiable:

- **Protected on the server.** Every `/admin` page and admin BFF call checks the admin session on the
  server before rendering or forwarding. Hiding a link or checking in the browser is never protection.
  Admin auth is separate from customer auth: its own httpOnly cookie, never shared with the store.
- **Never in search engines.** `/admin` is `noindex, nofollow` (metadata in `app/admin/layout.tsx`)
  and disallowed in `app/robots.ts`, and never listed in the sitemap. Only the store is indexed.

Owner's decisions for the admin:

- **Arabic only, RTL** (TD §8.3). Routes are `/admin/...` with no language prefix. Texts live in
  `messages/admin/ar.json`, read with `adminT(namespace)` on the server (`features/admin/i18n.ts`) and
  `useTranslations` in client components (`PanelTexts` in the panel, `AuthTexts` on the sign-in pages: only their own).
  Store messages never contain admin texts, and the other way round.
- **Mobile first.** The owner reviews orders from the phone (SRS §6): every screen works at phone width.
- **UI: shadcn/ui (Base UI flavour) + TanStack Table for lists** (TD §8.3), admin only.
  Components live in `components/admin/ui` (aliases in `components.json`), theme in
  `src/styles/admin.css` (brand blue as `--primary`, light only). Add one with
  `npx shadcn@4.24.1 add <name>`. These files are generated vendor code: keep edits small, and they
  may contain `useMemo` / `useCallback` (the rule against them is for our own code).
- **Two separate logins, never merged** (SRS §1 "separate admin link and login"; the contract has
  separate endpoints and token abilities). Admin (owner, staff): `/admin/login` -> `/admin/auth/login`.
  Store (customer, trader): `/{locale}/auth/login` -> `/auth/login`, built with the accounts feature.
  Never try one endpoint and then the other with the same credentials.
- **Auth:** server actions in `features/admin/auth/actions.ts` act as our BFF: they call
  `/admin/auth/login|logout` and keep the token in the httpOnly cookie `sl_admin` (7 days).
  `requireAdmin()` / `requireAbility()` in `features/admin/auth/session.ts` check `GET /admin/me` on the
  server. Every page under `app/admin/(panel)/` is behind that check (in its layout, inside
  `<Suspense>`); `proxy.ts` only does a quick "no cookie, go to login" redirect.
- **Abilities:** a section the user has no ability for is **not shown at all**, never a disabled
  item (SRS §6, §6.1). Sections are listed in `features/admin/nav.ts`; add one when its screens are
  built. Pages that need an ability call `requireAbility(...)`: the server refuses anyway.

Admin code lives in `features/admin/`, `components/admin/` and `app/admin/`, and the store never
imports from them.

### Reuse first

- Before writing a component, look in `components/` for one that fits. If something is used in two
  places, move it to `components/` (or a custom hook to `hooks/`).
- Features do not import each other's internals. Shared things live in `components/`, `hooks/`, `lib/`.
  A server `services.ts` function may be reused by another feature's screen.

### Code conventions

TypeScript strict, no `any`. Components in `PascalCase.tsx`, everything else `kebab-case.ts`.
Every UI string lives in `messages/ar.json` and `messages/en.json`, never in a component.

## Data layers

1. **Errors** (`lib/api/errors.ts`): every failed call becomes `ApiError { status, code, message, details }`.
   `code` is `null` when the server sent no error body (network failure, timeout: `status` 0).
   `fieldErrors` gives VALIDATION_FAILED's `{ field: [messages] }`.
2. **Server fetch** (`lib/api/server.ts`): `apiGet` / `apiFetch` with `locale` (sent as
   `Accept-Language`), `query` (`lib/api/query.ts` builds `brand[]=` and `opt[1][]=` shapes), optional
   `token`, 10 s timeout. It never caches: the service decides with `"use cache"`.
   A 404 renders the not-found page unless the service passes `handleNotFound: true`.
3. **Browser fetch** (`lib/api/client.ts`): `clientGet` to `/api/proxy/...`.
4. **Service** (`features/*/services.ts`): typed functions, server only. **Hook** (`features/*/hooks.ts`):
   wraps `clientGet` in `useQuery` / `useMutation` and owns invalidation.
5. **Usage:** a component never calls `fetch` directly. Server screens call services, client components
   call hooks.

Lists are page-based: `?page=`, `per_page` up to 48, response `{ data, meta: { page, per_page, total } }`.
Filters, sort and page live in the URL with the API's own param names.

## Errors

Every error body is `{ code, message, details? }`. `message` is translated by the server and ready to
show. **Show it as is. Never keep our own copy of server messages, never show a raw English one.**
Behavior per code is added here as features are built:

| code | UI behavior |
|---|---|
| `NOT_FOUND` (404) | not-found page |
| `PRODUCT_UNAVAILABLE` (404) | "not available" page with a link to `details.category`, `noindex` (SRS §2.3) |
| `VALIDATION_FAILED` (422) | each message under its field, from `details` |
| 429 | quiet message, no retry loop |
| 5xx / network | the route's error screen with a retry button |

Unknown code: show `message` if present, else a generic message from `messages/*.json`.

## Store rules

- **Prices:** the server sends final, rounded USD strings (`"1000.00"`) and, next to each, the
  Syrian pounds (`*_syp`, rounded up to 10). Never compute, round or compare prices on the client
  (TD, opening rule).
- **Store currency: Syrian pounds only** (owner's decision, 2026-12-19, replaces the contract's
  "show both currencies"). The store shows `*_syp` with `SypPrice` (`components/product/Price.tsx`):
  "154,690 ليرة سورية" / "SYP 154,690". **No dollar and no exchange rate anywhere in the store**
  (pages, cart, checkout, emails to customers, structured data: `priceCurrency: "SYP"`). A null
  `*_syp` (no exchange rate yet) shows "price not available", never a dollar amount.
  **No price filter** on product lists (owner's decision, 2026-12-19): only stock, brand and options.
  The dollar and the exchange rate live in the admin panel only (`formatPrice()`).
- **Retail vs wholesale:** the server decides from the token. The UI shows what it receives
  (`price_type`, `compare_at_price` only for retail). Never decide prices from a role on the client.
- **Variants, images, availability:** follow SRS §2.5 and §2.6 (pure helpers in `features/product`).
- **Emails: Arabic only** (owner's decision, 2026-12-28), whatever language the account uses.
  `/api/email-render` decides it and ignores the `locale` the API sends.
- **Visitor count: Google Analytics 4** (owner's decision, 2026-12-29), store only, never `/admin`, and only on
  `smartlife.sy` (`lib/analytics.ts`). Page addresses are cleaned before they are sent (no order numbers, tokens or
  search words). "Enhanced measurement" stays off in the Google panel: it would count twice and send full addresses.
- **WhatsApp is a contact link, never a way to order.** The floating button (owner, 2026-12-30) shows on every store
  page except the product page, the cart and the checkout.
- **Announcement bar** (owner, 2026-12-30): `components/announcement`, above the header on every store page, managed at
  `/admin/content/announcement` (`settings.manage`, the owner only). Messages are plain text, never HTML.
- **Customer reviews** (owner, 2026-12-30; look of 2026-12-31): the home page's last section, under the store's promises: a brand blue
  tile with the logo mark cropped large, then two customers quoted in their own words (`ReviewsStrip`). A click opens all the reviews over the
  whole screen. Added by hand at `/admin/content/reviews` (`content.manage`); `testimonials` in the API. Visitors never write reviews. No review markup in structured data.
  A review may carry the city and the product bought (a link, never a price).
- **A product that ran out** (owner, 2026-12-31): "غير متوفّر حالياً", and with `coming_soon` from the panel "غير متوفّر حالياً، سيتوفّر قريباً". Never "soon" alone.
- **Store look** (owner, 2026-12-31, from the client's pictures): every page is white cards (`components/ui/card-styles.ts`) on a
  light blue page; blue text straight on that page is `primary-on-soft`, never `primary`. The categories are
  one row in the header of every page, icon with the name under it and nothing behind, picked in the panel from our own 123 (`components/product/category-icons.ts`, never
  rename a key, server only in the store), never the category's picture, never
  repeated on the home. The home: the offers strip, light blue with
  our own 3D tag and gift (`public/offers`), the gift taller than the strip, so nothing around it may have `overflow-hidden`; the store's promises, one row on a
  solid dark blue band with leaning lines. Text on the brand blue is `on-brand`, never white. Never an
  invented rating, number of reviews, star or generated face. Product cards everywhere: picture, name, price, full button.
- **Digits:** Latin (0-9) in both languages. Prices are `dir="ltr"`.
- **Two directions:** Arabic is RTL, English is LTR. Use logical utilities only
  (`ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`, `text-start`), never `left` / `right` / `ml-` / `mr-`.
- **SEO** (SRS §7.3): every catalog page has `generateMetadata` with title, description, canonical
  and `alternates.languages`. Hidden products and search pages are `noindex`.
- **Images:** `components/ui/ApiImage` (three sizes from the server, lazy off-screen, placeholder on failure).
- **Empty sections and states:** as listed per screen in SRS §7.2.

## Design

Brand identity: `SL-Brand` sheet. Brand colors are the logo's own: blue `#009FE3`, gray `#9C9B9B`
(the sheet's printed hex `#00AEEF` / `#939598` are not used). Logo font: Swiss 721 Heavy.

| Token | Value | Use |
|---|---|---|
| `brand` | `#009FE3` | fills, accents, icons. **Never text, never under white text** (3:1 on white) |
| `brand-gray` | `#9C9B9B` | decoration, logo parts. Not body text (2.8:1 on white) |
| `brand-soft` | `#E5F7FF` | light blue backgrounds behind dark text |
| `primary` / `primary-hover` | `#007EB5` / `#006996` | buttons, links, active states (brand blue darkened to pass 4.5:1) |
| `fg` / `fg-muted` / `fg-subtle` | `#231F20` / `#656464` / `#959494` | text; `fg-subtle` only for non-essential hints |

- **Contrast:** text must reach WCAG AA (4.5:1, or 3:1 for large bold text). That is why the brand
  colors are not used for text as is.
- **Fonts:** Swiss 721 is the **logo** font only: it has no Arabic letters and needs a paid web licence.
  The logo is an SVG (`src/assets/brand/logo.svg`, icon-only `icon.svg`, favicon `app/icon.svg`), never typed in that font. Body text uses one font for Arabic and
  English: **IBM Plex Sans Arabic** (owner's choice), loaded with `next/font` in
  `app/[locale]/layout.tsx` (exposed as `--font-body`).
  Admin exception (owner's choice): figures in the panel may use the Latin faces of the same family,
  IBM Plex Sans (`font-latin`, prices) and IBM Plex Mono (`font-mono`, order numbers), latin subset only.

- **Tokens only:** colors, radius and font live in `@theme` in `src/styles/globals.css`.
  No hex values, no arbitrary colors (`bg-[#...]`), no inline styles in components.
  The one exception: values that come from API data (an option's `color_hex`, the announcement bar's colours and spacing).
- **Semantic names:** `primary`, `surface`, `fg`, `fg-muted`, `border`, `danger`, `success`...
- **Buttons:** `buttonStyles()` from `components/ui/button-styles.ts`, so all buttons match.
- **No UI kit on top** (no shadcn, MUI, Ant in the store). Missing component: build it in `components/ui`.

## Environment

| Variable | Purpose |
|---|---|
| `API_URL` | API URL with `/api/v1`, server only (TD §10). Locally `http://localhost:8000/api/v1` |
| `NEXT_PUBLIC_SITE_URL` | public URL of the store |
| `COOKIE_SECRET` | signs our cookies (when auth is built) |
| `REVALIDATE_SECRET` | shared with the backend for `/api/revalidate` |
| `MAIL_RENDER_SECRET` | shared with the backend (its `MAIL_RENDER_SECRET`): signs the emails it asks `/api/email-render` to render (T27) |
| `STOREFRONT_KEY` | shared with the backend (its `STOREFRONT_KEY`, REQ20): our server's searches get their own limit, 600 a minute. Empty: the visitors' 60 |

- Read variables only through `src/lib/env.ts` (validated with zod). No `process.env` elsewhere.
- Only public values get the `NEXT_PUBLIC_` prefix: those end up inside the browser JS.
- Secrets never reach the browser, never get logged, never go in a commit.

## Before opening a pull request

1. `npm run typecheck` and `npm run lint` pass.
   `npm run build` passes too (catches errors that dev mode hides).
2. Test the pages you touched in Arabic and English, desktop and mobile width.
3. The PR description says what changed, which SRS / TD sections it follows, how to test it
   (cmd commands), and anything left for later.

## Never do this

- Decide business behavior, or add a page / route the customer sees, without the owner's agreement
  when the SRS / TD do not cover it. (Technical helpers are fine: see Source of truth.)
- Work around a missing endpoint or field (borrowing data from another endpoint, computing it on the
  client). Add it to `BACKEND_REQUESTS.md` instead.
- Call `fetch` inside a component, or call the API from the browser without the BFF.
- Use axios. Mark a function that sends a token or reads cookies with `"use cache"`.
- Let a wholesale price into a cached page.
- Write API types by hand. They come from `lib/api/schema.d.ts`.
- Compute or format prices outside the server and `lib/format.ts`.
- Hardcode a color or a UI string, or use `left` / `right` / `ml-` / `mr-` classes.
- Add `useMemo` / `useCallback` / `memo` (React Compiler handles it).
- Store a token in `localStorage` or in a non-httpOnly cookie.
- Use `any`.
- Add a UI library, or import Base UI outside `components/ui` and `components/admin/ui`.
  Use shadcn or admin components in the store.
- Put a secret in a `NEXT_PUBLIC_` variable.
