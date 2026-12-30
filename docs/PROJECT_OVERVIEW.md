# ConnectWithLove

ConnectWithLove sells interactive gift websites in India. A visitor can try a fictional demo, personalize a design, save privately, confirm the price and track delivery. An operator verifies receipt manually. Delivery happens in the order page. No email or WhatsApp campaign runs in the background.

## Route map

Brackets stand for a real identifier. Treat order links, QR images and recipient URLs as secrets.

| Area | Paths |
| --- | --- |
| Store | / · /templates · /templates/[slug] · /categories/[slug] · /demo/[slug] |
| Occasions | /birthday-surprise · /anniversary-gifts · /love-gifts · /friendship-gifts · /wedding-invitations |
| Help | /about · /how-it-works · /faq · /pricing · /contact · /custom-request |
| Policies | /privacy · /terms · /refund · /delivery · /cancellation · /consent |
| Personal | /wishlist · /auth · /customize/[slug] · /account · /account/profile · /account/orders · /account/drafts · /account/gifts · /account/favorites |
| Checkout | /checkout/[draftId] · /payment/[orderId] · /order-confirmation/[orderId] |
| Delivery | /track-order · /orders (redirects to account orders) · /orders/[orderId] · /order/[token] for guest access · /gift/[token] for recipients |
| Administration | /admin · /admin/overview · /admin/orders · /admin/orders/[id] · /admin/payments · /admin/templates · /admin/templates/[id] · /admin/customers · /admin/gifts · /admin/media · /admin/reviews · /admin/coupons · /admin/requests · /admin/messages · /admin/analytics · /admin/settings · /admin/audit-logs |
| Server | POST /api/[action] including /api/cleanup · GET /api/image/[id] · GET /api/evidence/[id] |
| Discovery | /robots.txt · /sitemap.xml · /manifest.webmanifest · /icon.svg · /social.jpg |

Category slugs are new-year, birthday, anniversary, love, friendship, apology, wedding, family and special-moments. Older product aliases resolve to the same canonical design. The sitemap uses only canonical slugs.

## Storefront selection

The homepage and gift listing show New Year, Secret Love Letter, Virtual Birthday Cake and Our Love Story. The [read-only preview gallery](http://localhost:3000/preview) links to all four gifts and both New Year editions. The New Year card previews Premium. Personalize opens [the edition comparison](http://localhost:3000/templates/new-year). The Classic and Premium drafts and prices are independent. Both support a background track and optional song dedications in the scrapbook. See [phone preview and audio notes](PROJECT_STATUS.md). Delivery uses the same protected links as other designs. The opening countdown is a ten-second animation. Schedule an opening in the editor for an actual midnight release.

To restore a hidden design, add its canonical slug to `storefront` in `src/data/products.ts`. This changes merchandising only. Hidden designs retain their published state and direct links, including editors, while their demos and product pages are excluded from the sitemap and marked noindex. The previous home and navigation components are in `src/components/archive`. Search and filters are retained for larger collections.

## Template directory

Use each slug after /templates/, /demo/ or /customize/. For example, [preview a letter locally](http://localhost:3000/demo/secret-letter). Actual prices, photo limits, featured placement and validity follow the published database version.

| Code | Slug | Interaction |
| --- | --- | --- |
| CWL001 | secret-letter | Secret Love Letter, wax seal and note |
| CWL002 | midnight-birthday | Midnight Birthday, countdown and photo greeting |
| CWL003 | birthday-cake | Virtual Birthday Cake, candles and cake cutting |
| CWL004 | gift-box | Open Your Gift, ribbon and surprises |
| CWL005 | love-story | Our Love Story, dated milestones |
| CWL006 | scrapbook | Memory Scrapbook, page turns |
| CWL007 | reasons | Reasons I Love You, reveal cards |
| CWL008 | universe | Our Little Universe, memory stars |
| CWL009 | playlist | Forever Playlist, musical photo tracks |
| CWL010 | scratch-card | Scratch My Heart, scratch or reveal |
| CWL011 | puzzle | Puzzle of Memories, photo tiles |
| CWL012 | friendship | Best Friend Forever, quiz and certificate |
| CWL013 | apology | Please Forgive Me, optional replies |
| CWL014 | cinema | Cinematic Memories, chapters and gallery |
| CWL015 | wedding | Wedding Invitation, venue, schedule and RSVP |
| CWL016 | new-year | New Year Premium, scrapbook, 3D bouquet, flower portrait, letter, multilingual heart and fireworks |
| CWL017 | new-year-classic | New Year Classic, scrapbook, letter and fireworks |

See [architecture](ARCHITECTURE.md), [SQL model](DATABASE.md), [new templates](ADDING_A_TEMPLATE.md), [operations](BUSINESS_OPERATIONS.md) and [release evidence](FINAL_TEST_REPORT.md).
