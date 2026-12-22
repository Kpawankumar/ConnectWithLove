# Administrator guide

## Grant access

Apply the [operations migration](../supabase/migrations/202612230001_operations.sql) after the Phase 3 migrations. Sign in at /auth. The server checks the database role on the admin pages, management APIs, order preview and private payment screenshots. Entering an email address or a role field never grants privileges.

**Local only** — Register a fictional account, verify it using the on-screen demo code, then use a second terminal in the repository. Replace the example address with that verified local address.

```sh
node scripts/local.mjs admin operator@example.test --confirm
```

The command targets the local development cluster. It checks the verified account, records the grant and clears existing sessions. Sign in again and open [/admin](http://localhost:3000/admin). Keep this browser separate from your test customer. No shared password or application-level bootstrap endpoint exists.

**Hosted founder** — The founder must verify pawankumar731179@gmail.com through Supabase and sign in through the app. An authorized database operator must check the project and identity independently, review [bootstrap-admin.sql](../scripts/bootstrap-admin.sql) and run it once through a privileged SQL session. The script requires a confirmed auth.users identity linked to the matching application profile. It aborts on a missing match and invalidates sessions on a new grant. Sign in again. Never run bootstrap as part of deployment. For removal, an operator should delete the matching admin role, invalidate that profile’s sessions and record the action.

## Working in the dashboard

Use the sidebar or the mobile page selector. List screens accept search text and an exact status where applicable. Clear both fields and press Filter to reset. Reports use 12 records per page. Order CSV exports include all matching records, including customer email. Keep downloaded files private.

| Area | Actions |
| --- | --- |
| Overview and Analytics | Check verified totals, pending work, storage and product popularity. Local figures represent simulation data. |
| Orders and Payments | Open an order for its frozen terms, preview, history and evidence. Follow the [payment checklist](PAYMENTS.md). |
| Templates | Edit public copy and category membership. Choose a committed preview, publication and homepage placement. A change in price, validity or photo cap creates a new commercial version. Restore an earlier set of terms with the version selector. |
| Customers, Gifts and Media | Review ownership and usage. Open the linked order to inspect the gift, change access, extend validity or complete a deletion. |
| Reviews | Check the verified order and remove personal information from consideration. Approve keeps a review off the homepage. Feature approves and displays it. Reject hides it. |
| Coupons | Set fixed rupees or a percentage, minimum spend, usage cap, optional product and expiry in your browser's time zone. Disable a code to stop new redemptions. |
| Requests and Messages | Review private submissions, prepare a reply and record a resolution. See [support](CUSTOMER_SUPPORT.md). |
| Settings and Audit logs | Confirm changes and review administrator activity. Payment changes require separate confirmation. |

The registry controls executable designs and absolute photo limits. Catalog versions use the installed renderer version. Admins can switch approved preview artwork and commercial terms. Adding a new renderer or preview asset requires a reviewed source change. Existing receipts and gifts keep their frozen terms.

The maintenance switch pauses new editing, checkout and reference submission. Delivered gifts, order tracking, support and admin access remain available. The default validity applies when an administrator leaves the template days field blank.

## Frequent changes

- For a price change open /admin/templates, choose the product, enter the price in rupees and save. Check the new version, storefront, coupon minimum and checkout quote. The database stores paise. Confirm any manually written announcement still matches. Existing orders retain their terms.
- Use /admin/settings for display name, support email, WhatsApp, social links, delivery instructions, announcements, default validity and maintenance. Confirm with SAVE SETTINGS. Follow [payment setup](PAYMENT_SETUP.md) for sensitive changes. The wordmark and brand assets belong to ConnectWithLove. Owner-approved policy text is maintained in src/config/policies.ts.
- For a held payment open /admin/orders, review the personalization, advance to processing and ready, then publish. Immediate delivery follows approval by default. The buyer opens My orders or a saved guest order link, chooses the delivered order and downloads the QR or greeting card. Regeneration invalidates earlier recipient links. Always download a fresh QR after regeneration.
- Check expiring gifts on /admin/gifts. Extensions must be recorded while active. Review [cleanup and limits](MAINTENANCE.md) before any deletion.
