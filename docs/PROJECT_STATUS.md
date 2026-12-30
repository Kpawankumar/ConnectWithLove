# New Year 2027 storefront

## Storefront and gallery

The [storefront](http://localhost:3000/) and [template listing](http://localhost:3000/templates) show four designs with Preview and Personalize. The [preview gallery](http://localhost:3000/preview) opens New Year Premium or Classic, Secret Love Letter, Virtual Birthday Cake and Our Love Story. It also serves as the read-only Wi-Fi landing page. The arrow in each gallery demo returns to all four gifts.

The reported “Design unavailable” message on [the Premium editor](http://localhost:3000/customize/new-year) could not be reproduced against the running development database. The editor and draft API now read current published versions directly and local catalog reads bypass the shared cache. An editor load error offers a retry and a demo link. Automated checks simulate a failed draft open, retry it, then reload the editor.

## Garden, soundtrack and phone preview

[Premium](http://localhost:3000/demo/new-year) takes viewers from the scrapbook to a staggered bouquet that blooms in 14.4 seconds. The flower heart has time to settle before petals fill the viewport and reveal the first photo. A centred crop fills the device, including after rotation. Without a photo the flower heart remains. After the letter, **Light up the sky** turns the multilingual heart into golden particles that form 2027 and fade into the fireworks. The extra photo reveal and separate surprise step have been retired.

The playback controls fade away until the viewer taps, moves the pointer or uses the keyboard. Smaller screens and devices with fewer cores use fewer particles. Reduced motion shows still scenes with manual advance. When WebGL 2 is unavailable, local images replace the two WebGL scenes.

Both editions offer **Design → Soundtrack**. Choose a background track and optionally dedicate up to three songs with personal notes and a playlist heading. The recipient taps play, and one audio player handles both background music and song choices. Each upload must be an MP3 of up to 8 MB. The server keeps MPEG Layer III frames, separates audio from the photo quota, and uses the same draft ownership, signed media access, storage budget and cleanup rules. The private gift-audio bucket is configured for hosted use. No external service was used for testing.

For a read-only phone demo, run `npm run build` followed by `npm run phone`. The launcher snapshots the gallery and five fictional demos from a loopback production build using the isolated test database, then closes that Next.js process. Scan `.next/phone.png` on the same Wi-Fi. Port 3088 serves only the snapshot and static files from memory on a private interface. Stop the command to end access. Restart it after a build or network change.

The Three.js renderer loads on demand in Premium. The adapted rose code is distributed with its ISC notice. The heart uses original browser code and a local set of 48 phrases. See the [asset inventory](ASSET_LICENSES.md) and [notices](../public/new-year-notices.txt).

Typecheck, lint, the production build, four unit tests and all 56 Playwright checks passed. Coverage includes 360, 390, 768 and 1440 pixel widths, native fullscreen, reduced motion, WebGL fallback, MP3 validation, partial audio requests, draft recovery, private recipient access and revocation. The gallery checks cover each design and navigation back to the gallery.

Manual Chromium checks confirmed both automatic scene transitions and the full-screen flower portrait. The Wi-Fi address opened all five demos and completed New Year Premium at mobile size and returned 404 for the editor, admin, API and development socket paths. A separate physical phone and the router's client isolation settings have not been tested. No public deployment or live payment changes were made.

## Initial four-gift storefront

The local storefront shows New Year, Secret Love Letter, Virtual Birthday Cake and Our Love Story. The other twelve designs are unlisted. Their renderers, direct URLs, drafts and orders remain available. See the [route map and restoration notes](PROJECT_OVERVIEW.md). The header keeps How it works and Track order, and cards offer Preview and Personalize.

[Classic](http://localhost:3000/demo/new-year-classic) is ₹149 with six photos. [Premium](http://localhost:3000/demo/new-year) is ₹249 with twelve photos, a flower portrait, a multilingual text portrait and a gold particle finale. Both include a ten-second theatrical countdown, skyline, scrapbook, letter and fireworks. An actual midnight unlock uses the editor’s separate scheduled opening. The local migration adds CWL016 and CWL017 without changing existing template versions.

Typecheck, lint, production build, four unit tests and all 51 Playwright checks passed on the final run. Coverage includes 360, 390, 768 and 1440 pixel layouts, Firefox and WebKit mobile smoke checks, both New Year checkout quotes, a private photo upload, empty photos and reduced motion. An earlier run had two editor timeouts. Two subsequent full runs passed. Also checked the Premium keyboard flow and inspected mobile portrait renders in Chromium. No physical phone benchmarking, public deployment or live payment activation.

# Phase 5 status

The local implementation covers the storefront, all 15 interactive templates, private customization and delivery, manual payment workflows and operations. Phase 5 adds five occasion guides, configurable policies, SEO metadata and discovery, cache isolation, image and storage limits, cleanup previews, cross-browser fixes and Netlify deployment preparation.

See the [test report](FINAL_TEST_REPORT.md), [route map](PROJECT_OVERVIEW.md), [deployment guide](DEPLOYMENT.md) and [launch checklist](LAUNCH_CHECKLIST.md). The repository is private. No hosted preview or public deployment has been made. Live collection remains disabled. Supabase setup, real mail, the founder grant, host verification, backup rehearsal, policy approval and actual merchant verification are external launch steps.

Lint, strict type checking, 4 unit checks, the optimized build and the 46-test Playwright suite passed locally. Extended browser runs passed 25 checks each in Firefox and WebKit. The local Lighthouse homepage run scored 91 performance and 100 for accessibility, best practices and SEO. Production readiness remains blocked by missing external configuration.

## Earlier implementation history

The storefront and template engine run locally. The private repository is [Kpawankumar/ConnectWithLove](https://github.com/Kpawankumar/ConnectWithLove). No public deployment has been made.

## Phase 4 delivery

Checkout, payment review, order tracking, administration, delivery, support and database-backed analytics are implemented. Local order testing uses a simulated reference and a separate verified administrator. Real payment collection is disabled. No external messages were sent.

- All 15 designs support the checkout review, server-side totals and discounts, locked order snapshots, unique references and consent recording. Guest access uses scoped private links.
- Payment screenshots are private and time limited. Only an administrator can approve a submitted payment. Approval publishes immediately or holds for manual processing. Publication starts validity from delivery or the later scheduled opening.
- The protected admin area covers orders, payments, templates, customers, gifts, media, reviews, coupons, requests, messages, analytics, settings and audit history. Template terms are versioned independently of executable designs.
- Delivery includes in-app updates, current gift links, downloadable QR and personalized greeting PNGs, printing and customer-initiated sharing. Contact and custom briefs persist. Requests support revisions, refunds and deletion.

### Verification

Lint, strict TypeScript and the production build passed. All 33 Playwright tests passed against the optimized local app. Coverage includes the existing gift journeys and storefront checks at 360, 390, 768 and 1440 pixels. New coverage includes simultaneous checkouts, both coupon types, scoped guest orders, role checks, private evidence, duplicate references, rejection and resubmission, repeat approvals, held publication, QR and card downloads, recipient access, revisions, extensions, revocation, expiry, refunds and deletion.

Separately verified commercial version changes, stale draft rejection, restoration of the previous terms, maintenance mode, CSV download and revocation of the test admin role on the isolated test database. All 25 application tables have RLS enabled. The backend role cannot change order totals or receipts. Inspected rendered checkout, delivery and admin screens and corrected desktop sidebar overflow.

### Operator handoff

Read the [admin guide](ADMIN_GUIDE.md), [payment guide](PAYMENTS.md), [state transitions](ORDER_WORKFLOW.md), [support procedures](CUSTOMER_SUPPORT.md) and [operating checklist](BUSINESS_OPERATIONS.md).

No verified UPI account or production Supabase credentials were supplied. Hosted migrations, founder bootstrap, hosted storage and email, bank compatibility and receipt verification remain untested. The UPI test only serializes parameters offline. Production needs matching confirmed settings and a server enable switch. External refunds and support replies are manual. No automated external delivery provider, hosted scheduler or public deployment was enabled. The Phase 5 release review follows these historical checks.

## Phase 3 delivery

- The [local launcher](LOCAL_DEVELOPMENT.md) creates separate persistent PostgreSQL databases and private media directories for development and testing. The [production adapter](SUPABASE_SETUP.md) requires Supabase Auth, PostgreSQL, private Storage and server secrets. A missing production configuration fails closed.
- Email registration, verification, password recovery, login, sign-out, application sessions, guest access and database roles are implemented. The [account dashboard](http://localhost:3000/account) includes profile, orders, drafts, delivered gifts, RSVP responses and favorites.
- All 15 products use the six-step editor with autosave, conflict detection, recovery, editable multilingual samples, photo crop and rotation, captions, reordering, design controls, privacy and interactive previews.
- Checkout creates a pending order and a frozen gift snapshot at the server price. Separate guest order and recipient links support scoped reads. Paid delivery includes a QR download. Recipient access checks the password, payment and delivery status, schedule, expiry, revocation and disabled state. Customers can request changes or deletion.
- See the [database model](DATABASE.md) and [storage and retention guide](PRIVACY_AND_STORAGE.md).

### Local verification

- ESLint, strict type checking and the optimized Next.js build passed. All 31 Playwright tests passed in Chromium against the production build with the isolated local backend. This includes all 15 gift journeys, storefront checks at 360, 390, 768 and 1440 pixels, reduced motion and automated accessibility checks. Three timeouts on the first full run after the database role change were resolved by using two workers and allowing more time for actions. Assertions were retained.
- Ran the SQL migrations and seed on local PostgreSQL 18. Verified all 23 application tables have RLS enabled, all three bucket definitions are private and replaying the seed within a rolled-back transaction keeps 15 versions.
- The backend tests exercise schema validation, registration, verification, login, reset and session invalidation, guest autosave, cross-user denial, role restrictions, uploads and deletion, immutable checkout, QR download, independent recipient access, scheduling, password checks, revocation, expiry, cleanup and wedding responses.
- A missing production secret produced a generic HTTP 503 without issuing a session cookie. The environment validator rejected missing settings. No hosted data was accessed.

### External checks at the end of Phase 3

No Supabase credentials were available. Hosted email delivery, real auth.uid() identity checks, TLS connectivity, hosted object permissions and scheduled cleanup still need the acceptance checks in the setup guide. The local payment simulator is confined to local mode. Real payment verification and fulfillment are planned for Phase 4. No hosted scheduler, billing or deployment was enabled. Change and deletion requests require manual processing.

## Phase 2 delivery

All 15 version 1 experiences have a demo, product page and local editor. The catalog retains legacy slug aliases and wishlist lookup. Artwork is captured from the live experiences. Prices range from ₹49 to ₹499 and validity from 7 to 180 days. Countdown dates use India time.

| ID | Demo | Main interaction |
| --- | --- | --- |
| CWL001 | [Secret Love Letter](http://localhost:3000/demo/secret-letter) | Break the seal and unfold a handwritten letter |
| CWL002 | [Midnight Birthday](http://localhost:3000/demo/midnight-birthday) | Count down to midnight and open a carousel |
| CWL003 | [Virtual Birthday Cake](http://localhost:3000/demo/birthday-cake) | Switch on lights, light candles, wish, blow and cut |
| CWL004 | [Open Your Gift](http://localhost:3000/demo/gift-box) | Unwrap a parcel and find its hidden note |
| CWL005 | [Our Love Story](http://localhost:3000/demo/love-story) | Follow a dated milestone path |
| CWL006 | [Memory Scrapbook](http://localhost:3000/demo/scrapbook) | Swipe through a paper album |
| CWL007 | [Reasons I Love You](http://localhost:3000/demo/reasons) | Reveal up to 100 personal cards |
| CWL008 | [Our Little Universe](http://localhost:3000/demo/universe) | Explore a constellation of memories |
| CWL009 | [Forever Playlist](http://localhost:3000/demo/playlist) | Play photo tracks and read liner notes |
| CWL010 | [Scratch My Heart](http://localhost:3000/demo/scratch-card) | Scratch foil or use a keyboard reveal |
| CWL011 | [Puzzle of Memories](http://localhost:3000/demo/puzzle) | Swap picture tiles by touch, drag or keyboard |
| CWL012 | [Best Friend Forever](http://localhost:3000/demo/friendship) | Answer a quiz and receive a certificate |
| CWL013 | [Please Forgive Me](http://localhost:3000/demo/apology) | Read an apology and respond voluntarily |
| CWL014 | [Cinematic Memories](http://localhost:3000/demo/cinema) | Choose a viewer and navigate film chapters |
| CWL015 | [Wedding Invitation](http://localhost:3000/demo/wedding) | View the schedule, preview an RSVP and share |

### Phase 2 verification

- Strict type checking, lint, optimized Next build and 25 Playwright tests on the production server. The tests cover registry limits, 15 recipient journeys and local editors, a simulated midnight rollover, canvas input, and the seven storefront checks.
- Chromium touch emulation at 360px. Additional checks at 320, 390, 768 and 1440px. Checked audio playback, mute, replay, fullscreen where supported, reduced motion, long names, long messages, blank photo sets, console errors and axe WCAG A/AA rules on initial demo screens. These are automated checks, not a physical device, Safari or screen reader certification.
- Local published-mode checks covered valid, expired and unsupported data. Network inspection on the letter and puzzle routes confirmed separate dynamically loaded components.
- Addressed a development canvas reset, long scrapbook dedication overflow, a seal label mismatch and contrast during transitions.

See [roadmap](ROADMAP.md), [template guide](ADDING_A_TEMPLATE.md), [asset inventory](ASSET_LICENSES.md) and [research notes](TEMPLATE_SOURCES.md).

## Phase 1 baseline

### Delivered

All requested public route families, loading and error states, a custom missing page, eight occasion collections, 15 catalog entries, live demos, local photo and message previews, browser wishlist, URL-based search and filters, pricing, FAQ and email draft forms. Reviews are hidden until approved content exists.

The original 15 entries shared three preview formats (letter, card and album). Photos and icons are original generated assets. Instagram access was limited during reference research.

### Verification

- npm dependencies installed. npm audit reported zero vulnerabilities at verification.
- Strict type checking, ESLint and optimized Next.js build passed.
- Seven Playwright tests passed on the production build in Chromium. The store flow ran at 360, 390, 768 and 1440 CSS pixels. Checks include rapid typing, URL persistence, sorting, empty results, mobile drawers and Escape, favorites, music controls, envelope, albums, invalid input, photo preview, edits and email draft generation.
- Route checks cover the public pages, all catalog and occasion slugs and a missing page. Reduced motion and axe WCAG A/AA checks ran on home, catalog, one detail page and contact. No violations reported by those checks. No physical device, Safari or manual screen reader certification.
- The first desktop run caught stale search parameters. Search now captures typed input immediately and merges changes with the current URL.
