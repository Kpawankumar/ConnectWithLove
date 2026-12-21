# Phase 2 status

The storefront and template engine run locally. The private repository is [Kpawankumar/ConnectWithLove](https://github.com/Kpawankumar/ConnectWithLove). No public deployment has been made.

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

## Verification

- Strict type checking, lint, optimized Next build and 25 Playwright tests on the production server. The tests cover registry limits, 15 recipient journeys and local editors, a simulated midnight rollover, canvas input, and the seven storefront checks.
- Chromium touch emulation at 360px. Additional checks at 320, 390, 768 and 1440px. Checked audio playback, mute, replay, fullscreen where supported, reduced motion, long names, long messages, blank photo sets, console errors and axe WCAG A/AA rules on initial demo screens. These are automated checks, not a physical device, Safari or screen reader certification.
- Local published-mode checks covered valid, expired and unsupported data. Network inspection on the letter and puzzle routes confirmed separate dynamically loaded components.
- Addressed a development canvas reset, long scrapbook dedication overflow, a seal label mismatch and contrast during transitions.

## Next dependencies

Local edits and RSVP responses are temporary. The published renderer accepts supplied data, with a browser expiry check only. Server authorization, real links and QR codes, Supabase storage, saved RSVPs, payment, order processing and deployment remain later work. See [roadmap](ROADMAP.md), [template guide](ADDING_A_TEMPLATE.md), [asset inventory](ASSET_LICENSES.md) and [research notes](TEMPLATE_SOURCES.md).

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
