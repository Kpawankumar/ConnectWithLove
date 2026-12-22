# Business operations

## Before opening

1. Follow [local development](LOCAL_DEVELOPMENT.md) for a private simulation or [Supabase setup](SUPABASE_SETUP.md) for a configured server. Apply pending migrations only. Never reset an existing database. The Phase 4 migration preserves existing receipts and status where available.
2. Follow the [admin guide](ADMIN_GUIDE.md). Confirm the account, pricing, approved preview artwork, photo limits, categories and commercial versions. Check the mobile storefront after changes.
3. Set the business display name, public support address, approved WhatsApp number if available, social links, announcement and delivery instructions. Leave collection disabled without verified merchant details. Check customer-facing terms, delivery expectations and refund handling before launch.
4. Test an end-to-end local order with two separate browser sessions. Use fictional data. Verify the recipient link, password, scheduled access, QR download and revocation. Check [payment setup](PAYMENTS.md) before any separately authorized production test.
5. Confirm cleanup scheduling and log redaction. Exclude /admin, /checkout, /payment, /orders, /order, /order-confirmation, /track-order, /gift and private APIs from caches and analytics. Do not retain unneeded screenshots or CSV exports.

## Routine work

- Review payment submissions against the actual account. Resolve rejected references, pending approvals and held fulfillment. Follow the [state guide](ORDER_WORKFLOW.md).
- Review messages, custom work, revisions, refunds and deletion requests. Confirm customer follow-up before closing each case. See [customer support](CUSTOMER_SUPPORT.md).
- Watch expiring gifts and storage. Run the authenticated cleanup job regularly and check failures. Review audit records after access, payment or configuration changes.
- Delivery is in-app. Customers receive an account notice and an automatically refreshed order view. Copy, native share, WhatsApp, printable card and PNG downloads are customer-initiated. External email and WhatsApp dispatch are manual. No outbound messaging provider is active.

## Reading analytics

Dashboard metrics come from PostgreSQL. Orders includes all confirmed checkouts. Verified revenue and average order value use orders currently marked paid. Full refunds are excluded and reported separately. Pending payments includes awaiting payment and submitted orders. Active gifts exclude disabled, revoked, still-locked and expired gifts. Expiring counts eligible delivered links expiring within seven days. Storage sums gift object sizes and retained evidence bytes, excluding database overhead. Popularity compares orders and verified totals by template. The local database contains simulations only.

## Incident response

Pause new editing and checkout with Maintenance. Disable payment collection in admin and remove the server enable switch if the destination is in doubt. Preserve the audit trail. Review account and payment access before resuming. Disable a specific gift or revoke its link without pausing unrelated deliveries. Previously downloaded files cannot be recalled.
