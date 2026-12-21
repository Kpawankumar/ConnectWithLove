# Adding or replacing a gift

1. Start with src/templates/secret-letter. Give the new folder a unique lowercase slug. Every folder contains config.ts, index.tsx and style.css.
2. In config.ts, call define with a unique permanent CWL ID, slug, version, display metadata, INR price, photo limit, validity, category names from site.ts, features, theme colors and any old slugs. Provide fictional demo data. The first category is the default occasion. Define derives a Zod schema and defaults from these settings. A sample date, milestone list, quiz, reasons or venue makes the corresponding input required. Update model.ts and Editor.tsx together when adding a field.
3. Export a default component accepting Props from ../model. It receives validated GiftData and a mode. Keep state inside the experience so Replay resets it. Use shared Photo, Reel, End, Clock and Sound when appropriate. Use the engine audio controls and clean up timers. Scope CSS under the slug. Test reduced motion and keyboard input. Countdown dates use midnight in India.
4. Add the config to definitions in src/data/products.ts and the matching lazy import in src/templates/Engine.tsx. Only plain product records cross server component boundaries. The three routes resolve the same canonical slug. The marketplace uses all categories and derives available types and prices.
5. Run npm run dev on port 3000, open /demo/your-slug and /customize/your-slug and verify the interactions. Run node scripts/previews.mjs to regenerate captures. Review the crop, commit only intended WebP changes and record any asset licenses. The script uses Playwright and Sharp from the locked installation.
6. Extend tests/gifts.spec.ts with the expected limits and complete interaction sequence. Run npm run typecheck, npm run lint, npm run build and npm test.

## Replacing a design

For a compatible visual change replace the component and its styles in place. Preserve the ID and slug for bookmarks and wishlist entries. For incompatible data changes bump templateVersion. The current catalog accepts one active version per ID and refuses mismatched data. Before replacing a version that has live recipients, keep a renderer for the older ID/version pair or migrate its stored gifts first.

## Modes

Demo uses fictional content. Editor holds a temporary draft and local object URLs. A future trusted server route can supply validated data to `<Engine mode="published" data={gift} />`. Published mode hides shopping actions and the countdown bypass, and checks expiresAt when provided. Enforce access and expiry on the server before returning private data. The browser check is presentation only.

The wedding component captures a guest and reply locally. Connect this submission to an invitation-scoped action in Phase 3. Share currently uses the system share sheet or clipboard with invitation text and the map URL. Only published mode adds the recipient URL.
