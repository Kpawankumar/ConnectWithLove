# Owner launch checklist

Complete these checks before public access. A green local test run covers only the local adapters.

## Business approval

- [ ] Confirm business name, founder details, public contact, support ownership, permitted WhatsApp number, prices, included changes, tax treatment, invoicing and required disclosures with qualified advisers.
- [ ] Review [public policy copy](../src/config/policies.ts) covering personal information, children and photo consent, customer rights, cancellations, refund criteria and processing times, delivery, validity, extensions and content complaints. Set response targets and a dispute process. Confirm the displayed language matches what staff will do.
- [ ] Approve the processing locations and provider terms, data retention periods, backup schedule, deletion and incident response owner. Include order snapshots, evidence, financial records, support cases, host logs and backup copies.
- [ ] Review [asset provenance](ASSET_LICENSES.md), rights to supplied content and third-party notices. Remove unapproved review or marketing content.

## Private acceptance

- [ ] Verify private GitHub access, trusted build branch and Free plan quotas. Disable billing and auto-recharge. Confirm owner-only Netlify visibility before deploying. Test signed-out denial on every deployment URL.
- [ ] Apply reviewed pending migrations and seed a fresh project. Verify TLS, restricted login, RLS, storage policies, private upload/download, orphan cleanup in disposable storage and restore rehearsal. Inspect the [database checks](../scripts/verify-database.sql).
- [ ] Configure confirmed email sign-up and recovery with an authorized sender. Test delivery, password reset, session revocation and two-user isolation. Verify the founder independently before the explicit administrative grant. No sample operator or test records in production.
- [ ] Run lint, type checking, unit tests, production build, browser tests, npm audit and environment validation. Verify host response headers, origin, trusted IP handling, upload sizes, rate limits and private-route caching. Test portrait, landscape and a real in-app browser on the private site.
- [ ] Verify all published designs, links and pricing. Confirm the checkout-off contact path, customer support, scheduled unlock, expiry, revocation and QR destination. Test cleanup previews and assign maintenance responsibility.

## Separate release decisions

- [ ] Approve the final stable origin and public launch. Check the live support inbox, maintenance setting, canonical and social previews, robots and sitemap. Enable CWL_INDEXING only for the approved public site. Keep payment collection disabled unless separately authorized.
- [ ] Validate actual merchant ownership and procedures. Complete [payment setup](PAYMENT_SETUP.md) only after approval. Before accepting transfers require `npm run check:ready` to pass, followed by independent verification of the payment destination, reconciliation and refund process.
- [ ] Monitor usage and errors after release. Know how to pause orders, restrict access and roll back. Record the release commit and responsible operator.
