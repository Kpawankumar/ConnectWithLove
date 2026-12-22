# Phase 5 release verification

The release was tested locally on Windows with Node 24, Next.js 16.5.3, Playwright and isolated PostgreSQL. The optimized application ran at localhost:3101. Data, payment references, email codes, administrator roles and media in automated tests were fictional. No real payments, customer messages, hosted cleanup or hosted deployment were performed.

## Results

| Check | Observed result |
| --- | --- |
| npm run lint | Passed |
| npm run typecheck | Passed |
| npm run test | 4 Node tests passed |
| npm run build | Optimized build passed |
| npm run test:e2e | 46 passed, including Firefox and WebKit smoke checks |
| Firefox storefront and gift suites | 25 passed |
| WebKit storefront and gift suites | 25 passed |
| npm audit | 0 known vulnerabilities reported |
| npm run check:env and npm run check:ready with no credentials | Both returned a nonzero exit as expected. Real launch remains blocked. |

The extended Firefox and WebKit runs followed the audio, upload and fullscreen fixes. The final rebuild also tightened the image optimizer allowlist, deployment checks and initial interaction readiness. A WebKit smoke run had intermittently missed an early envelope click. With the gift controls kept inert until initialization, three consecutive focused WebKit runs passed. The main suite includes smoke coverage in both engines.

## Evidence and scope

- The store suite covers navigation, responsive menus and Escape, filters, sorting, wishlist persistence, all 15 product pages, editor input validation, uploads, previews, contact links, 404 handling and reduced motion. The release suite checks public and private metadata, headers, canonical links, discovery, product data and an actual local contact submission.
- Each of the 15 [gift journeys](../tests/gifts.spec.ts) exercises the interactive reveal, music, mute, replay, images and the corresponding editor with long text. Tests also cover timed unlock, accessible scratch reveal, photo puzzle controls and RSVP. The Firefox run uses clicks for fullscreen because its emulated touch did not authorize fullscreen. Clipboard sharing is tested in Chromium and the manual copy fallback is tested in the other engines.
- [Backend checks](../tests/backend.spec.ts) cover verification, login, logout, recovery, sessions, guest and account isolation, valid and invalid media, deleting photos, draft recovery and conflicts, concurrent orders, discounts and server prices, duplicate transaction references, rejected submissions, approval and held delivery. Tests verify the QR pixels against a QR generated for the authorized recipient URL and download the greeting PNG. No physical camera scan was performed.
- Additional backend checks cover unauthorized access, password and schedule gates, expiry, revocation, regenerated links, signed media, account and admin pages, audit and workflow data, support requests, revisions, validity extension, deletion, refunds and a cleanup preview followed by isolated application. The read-only SQL checks passed for 25 RLS tables, trigger presence, draft transfer, restricted grants and 15 seeded designs. No hosted founder identity exists in this database.
- Chromium layout checks covered 320, 360, 390, 430, 768, 1024, 1440 and 1920 CSS pixels plus 844 × 390 landscape. The matrix checked document width on the storefront, catalog, editor, contact, example product, guide, policy and all 15 demos. Checkout, payment, delivery, the admin overview and the admin orders table were also checked at all eight requested widths. The full store journeys used 360, 390, 768 and 1440. Reviewed 62 mobile opening views including all 57 sitemap pages plus wishlist, account, authentication, tracking and customization. Also reviewed checkout, admin and delivery captures. These checks do not cover every browser, device or interaction state.
- WebKit uncovered two issues in the homepage music and editor. Browsers without Web Audio now have an original MP3 fallback. Files with missing MIME information get an image signature check before preview. Server-side decoding and re-encoding remain mandatory.
- Automated axe checks covered representative store pages and demos. A local Lighthouse 13.9.1 mobile test of the optimized homepage measured **91 performance, 100 accessibility, 100 best practices and 100 SEO**. LCP was 3.5 seconds and CLS was 0. This was one lab sample during development. No production traffic, hosted latency, manual screen reader or physical Instagram browser measurements are available.

## External acceptance

No authorized Netlify or Supabase runtime was available. Hosted migrations, Supabase Auth and SMTP delivery, private bucket policies, hosted founder verification, host-specific headers, provider quotas, recovery, merchant account ownership and live settlement are unverified. In-app order delivery, guest access and simulated staff approval were tested locally. Follow [deployment](DEPLOYMENT.md) and [owner checks](LAUNCH_CHECKLIST.md) before enabling public traffic or money collection.
