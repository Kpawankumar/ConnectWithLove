# Adding or replacing a gift

1. Start with src/templates/secret-letter. Give the new folder a unique lowercase slug. Every folder contains config.ts, index.tsx and style.css.
2. In config.ts, call define with a unique permanent CWL ID, slug, version, display metadata, INR price, photo limit, validity, category names from site.ts, features, theme colors and any old slugs. Provide fictional demo data. The first category is the default occasion. Define derives a Zod schema and defaults from these settings. A sample date, milestone list, quiz, reasons or venue makes the corresponding input required. Update model.ts, draft.ts and Editor.tsx together when adding a field.
3. Export a default component accepting Props from ../model. It receives validated GiftData and a mode. Keep state inside the experience so Replay resets it. Use shared Photo, Reel, End, Clock and Sound when appropriate. Use the engine audio controls and clean up timers. Scope CSS under the slug. Test reduced motion and keyboard input. Countdown dates use midnight in India.
4. Add the config to definitions in src/data/products.ts and the matching lazy import in src/templates/Engine.tsx. Only plain product records cross server component boundaries. The three routes resolve the same canonical slug. The marketplace uses all categories and derives available types and prices.
5. Add a new forward SQL migration with the matching published template, commercial version, renderer_version matching templateVersion, price in paise and category links. Keep supabase/seed.sql aligned for new environments. Avoid editing a migration already applied. Run npm run dev on port 3000, open /demo/your-slug and /customize/your-slug and verify the interactions. Run node scripts/previews.mjs to regenerate captures. Review the crop, commit only intended WebP changes and record any asset licenses. The script uses Playwright and Sharp from the locked installation.
6. Extend tests/gifts.spec.ts with the expected limits and complete interaction sequence. Run npm run typecheck, npm run lint, npm run build, npm run test and npm run test:e2e. Update the route inventory and seed verification query in scripts/verify-database.sql when changing the expected product set.

## Replacing a design

For a compatible visual change replace the component and its styles in place. Preserve the ID and slug for bookmarks and wishlist entries. For incompatible data changes bump templateVersion. The current registry accepts one renderer version per ID and refuses mismatched data. Before replacing a version that has live recipients, keep a renderer for the older ID/version pair and schema. Purchased snapshots are immutable.

## Modes

Demo uses fictional content. Editor loads a server-owned draft and uses signed image URLs. The published renderer receives a snapshot only after server access checks. Verify the ID and version match the registry, preserve previously purchased versions and never store temporary image URLs in a snapshot.

Wedding responses persist only in published mode. That submission rechecks the gift token and password grant. Share uses the system share sheet or clipboard. Only published mode adds the recipient URL.
