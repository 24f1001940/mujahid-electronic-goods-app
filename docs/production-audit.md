# Production audit

Audit date: 2026-10-28  
Repository: `24f1001940/mujahid-electronic-goods-app`  
Live site: [mujahid-electronics-next.vercel.app](https://mujahid-electronics-next.vercel.app/)  
Last deployed commit verified through GitHub's Vercel checks: `021b1f0746a3116cae70aafed2974f30414f8f18`.

This audit covers the repository source, the current local POS changes, and the live public page. The attached snapshot was read only. The deployed public page loaded eight seeded products; the Vercel project metadata API itself was not accessible to this connection, so environment variables, aliases, and database policies could not be inspected directly.

## Audit checklist

| Severity | Module | Reproduction / evidence | Root cause | Proposed fix | Verification |
| --- | --- | --- | --- | --- | --- |
| P1 | Client data privacy | In a browser profile containing shop records, open `/`. Setup calls `initDatabase()` and then `refreshAllData()` before checking `/api/auth/session`. The refresh loads products, repairs, invoices, Khata, expenses, raw materials, and orders. The client imports `db.js`, whose seed contains cost and minimum prices. | Public storefront and authenticated POS share one client component and loader. UI state is the boundary between public and administrative data. | Split public catalog DTOs from private records; load private records only after server-verified auth; move private seed data to server-only code and an authenticated bootstrap. | Confirm private values are absent from anonymous bundles/responses and test anonymous/authenticated browser contexts separately. |
| P1 | Public repair and bill tracking | On the public Track view, enter at least three characters. The page searches local repairs and invoices using phone, token, and invoice-number substrings, then renders repair details and invoice line/warranty details. | Tracking reads full local record arrays and uses partial identifiers as identity verification. It cannot find records created on another device. | Use a server endpoint with a high-entropy customer token or equivalent verification; return only the matching reference and current status. | Test a valid token from a second browser and confirm invalid/partial identifiers reveal no records. |
| P1 | Online orders | Add a product and submit the public cart. `sendPublicCartToWhatsApp` writes only to the visitor's IndexedDB, labels it `SYNCED` when `navigator.onLine` is true, then opens WhatsApp. No public order endpoint exists. | Local persistence is mistaken for shared persistence; network reachability is mistaken for a completed sync. WhatsApp is opened after an async write and may be popup-blocked. | Add a validated, idempotent server order endpoint that rechecks price and stock, persists to shared storage, and returns a reference. Preserve the cart on failure and provide a retry path. Open WhatsApp synchronously or offer a follow-up action. | Submit on one browser and confirm an authorized admin sees it on another; test failures and duplicate retries. |
| P1 | Service worker | The deployed page registers `public/sw.js`. Its fetch handler caches every successful GET, including API paths, and falls back to any matching cached response; on a miss it may return cached `/`. Offline reload did render the storefront shell. | Cache policy is not allowlisted by resource or route and does not exclude auth or mutable records. | Cache only static assets and explicitly approved public shell resources. Bypass `/api/`, use cache versioning, and avoid stale inventory/auth responses. | Verify the shell works offline while APIs and mutable data never return cached responses. |
| P1 | Cloud sync / replacement | `POST /api/cloud-sync` accepts table arrays without schema validation or payload-size limits. With `replaceCloud`, it deletes all rows in each table before processing the rest; a later error can leave a partial replacement. Demo reload also calls cloud replacement. | Replacement is sequential, broadly destructive, and lacks a validated atomic swap or explicit conflict/deletion semantics. | Bound and validate every payload; separate normal sync from replace; require deliberate confirmation and a backup; stage/verify before swapping; add idempotency and deletion handling. | Use isolated database fixtures for malformed payloads, retries, partial failures, and rollback. |
| P1 | Backup restore | Restore clears and repopulates tables one at a time after parsing JSON, with no schema/version validation or cross-table transaction. A later failure can leave earlier tables replaced. | Restore is non-atomic and accepts arbitrary imported objects. | Validate a versioned backup fully, then restore in one IndexedDB transaction with a useful summary and rollback on failure. | Test valid, old, malformed, oversized, and interrupted fixtures and verify the original database remains intact on failure. |
| P1 | Supabase access policy | `supabase/schema.sql` creates business tables but does not enable RLS or define policies; it leaves setup to an operator. Deployed policy configuration was not accessible for inspection. | Production privacy depends on a manual external setup step. | Enable RLS in migrations and define the intended staff/service-role access model; deny anonymous access to business tables. | Inspect deployed policies and test anonymous, staff, and service-role access separately. |
| P1 | Authentication/API hardening | Login verifies credentials and signs an HttpOnly cookie, but there is no rate limit, explicit request-size limit, or origin check. Cloud sync lacks request-schema and size limits. | Authentication endpoints lack abuse controls and bounded input handling. | Add server-side throttling, bounded request parsing, origin checks, and shared validators while preserving the signed-cookie session. | Test invalid/repeated logins, expired cookies, malformed/oversized bodies, and cross-origin requests. |
| P2 | Search relevance | On the live catalog, searching `ahu` returned Ahuja plus unrelated MZ microphone and microphone-wire products. | The manual subsequence matcher accepts scattered letters across names/keywords and appends those results after Fuse matches. | Rank exact name/model/category matches first, tighten typo tolerance, and remove the broad subsequence fallback. | Unit-test exact terms, model numbers, supported Hindi/Urdu fields, typos, and unrelated near-matches. |
| P2 | Navigation/direct URLs | Direct visits to `/products/dawat-mic-complete-set` and `/admin/pos` return Next.js 404 pages. | Storefront and admin views are selected by React state inside `/`; there are no route files for these pages. | Introduce shared layouts and real route-level pages, with server authorization for protected admin routes. | Open routes directly, refresh, and test browser back/forward navigation. |
| P2 | Money and business dates | Invoice/report date keys use `toISOString().slice(0, 10)` even though the shop timezone is Asia/Kolkata. Money calculations use JS numbers in rupees and validation is mainly client-side. | UTC dates can differ from the intended business day near IST midnight; calculations have no consistent validated paise boundary. | Centralize IST business-date helpers and use validated integer paise or integer-rupee contracts. | Test dates around IST midnight, discounts, split payments, and due balances. |
| P2 | Sync status | The admin status pill says “Synced” whenever `navigator.onLine` is true. | Connectivity is used as a proxy for successful sync. | Show connectivity separately from pending changes, last successful sync, errors, and retry state. | Test online-with-pending, offline, failed sync, and completed sync states. |
| P2 | Branding/product imagery | `src/app/favicon.ico` and the untracked `public/favicon.ico` are identical 1,809,038-byte 1280px images. The manifest declares small ICO sizes; seed products use external Unsplash URLs as product images. | One large raster is reused for favicon and UI, and catalog photos are not verified against the listed product models. | Generate correctly sized brand assets and use real shop photos or a neutral placeholder where photography is unavailable. | Check decoded dimensions, manifest declarations, transfer size, and each image against owner-provided photos. |
| P2 | Public claims/contact | About content includes operating hours and the storefront claims “Genuine products”; their source is not documented in the repo. Email fallback text hardcodes a personal Gmail address. | Public policies/claims and a personal contact address are embedded in UI code. | Verify public claims and hours with the owner; read sender/contact details from server configuration. | Owner review plus a client-bundle scan for personal addresses. |
| P2 | Accessibility/responsiveness | The public dock is fixed. At 768px it is visible while the footer has only 24px bottom padding, so the dock can cover footer content. Some controls rely on placeholders or titles rather than labels. | Responsive layout uses viewport breakpoints without tablet safe-area clearance, and some controls lack semantic labels. | Add tablet footer clearance, associated form labels, accessible names, and dialog focus/Escape behavior. | Keyboard-only, screen-reader, browser zoom, and 360/390/768/1280/1440 checks. |
| P2 | Maintainability/tests | `src/app/page.js` combines storefront, POS, inventory, finance, repair, and backup logic. The test suite has three payment-calculation tests. Baseline lint reports eight `<img>` warnings and no errors. | Responsibilities are tightly coupled; persistence, security, and customer workflows have no automated coverage. | Extract cohesive route/components and domain services gradually; add tests before replacing critical workflows. | Run lint, tests, build, and focused integration/browser workflows for each migrated area. |

## Browser and baseline checks

- The live homepage loaded and displayed eight seeded catalog products.
- At 360×800, 390×844, 768×1024, 1280×800, and 1440×900, `document.documentElement.scrollWidth` did not exceed `innerWidth`.
- The fixed dock appears at 360, 390, and 768px; at 768px the footer has only 24px bottom padding.
- An unmatched search displayed an empty state. Searching `ahu` returned three products, including unrelated results.
- Direct product-detail and `/admin/pos` URLs returned 404.
- The service worker controlled the page; an offline reload rendered the public shell and catalog from cache. This does not verify offline POS or private-data safety.
- `npm test`: 3 passed, 0 failed. `npm run lint`: 0 errors, 8 `<img>` warnings. `npm run build`: passed for the pre-audit POS changes.

## Access and data limitations

- Authenticated admin screens were not opened because no shop login was provided. The root client app has a login modal, but `/admin/pos` is currently 404.
- GitHub's Vercel status checks for commit `021b1f0` succeeded, but the Vercel metadata API was not available to this connection. Production environment variables, aliases, and Supabase policies remain unverified.
- Real product photos, operating hours, and owner-approved warranty/service wording were not supplied.

## Baseline line counts

Counts compare deployed commit `021b1f0` with the workspace before audit implementation. `public/favicon.ico` is an asset and is excluded.

| Category | Commit `021b1f0` | Current workspace |
| --- | ---: | ---: |
| Source (`src/**`, `public/sw.js`, `supabase/*.sql`) | 4,837 | 5,036 |
| Tests (`test/**`) | 43 | 43 |
| Documentation (`README.md`, `DEPLOYMENT.md`, `AGENTS.md`) | 128 | 128 |

## Recommended implementation order

1. Stop unauthenticated loading of private records and remove test customer data from public/client seeds.
2. Replace local-only public order and tracking flows with validated server endpoints and truthful failure states.
3. Restrict service-worker caching; harden cloud sync, restore, authentication, and database policies.
4. Fix search ranking, IST money/date contracts, and tablet footer clearance.
5. Split the monolithic page into real public/admin routes and cohesive components; add workflow tests and optimized assets.
