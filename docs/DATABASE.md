# PostgreSQL data model

Use the ordered SQL in [supabase/migrations](../supabase/migrations) and then [seed.sql](../supabase/seed.sql). Apply migrations once via a migration ledger. Local setup records filenames in local_migrations. Add forward migrations for changes after initial setup. Never replay the local compatibility scripts against Supabase.

| Tables | Purpose and invariants |
| --- | --- |
| profiles, user_roles, sessions | Guest and verified identities, unique role assignments and hashed, expiring application sessions. Verified production profiles reference auth.users. |
| categories, template_categories, templates, template_versions | Published products and category membership. Unique code, slug and template/version pair. Prices use positive integer paise. |
| gift_drafts, gift_media | Owner and version, revision, expiring form data and storage references. Media ownership follows an unlocked draft when a guest signs in. |
| orders, order_items, payments | Customer, email, optional guest access, order status, payment status, captured prices and unique payment references. |
| gifts | Owner, order item, version, frozen validated JSON, token, password hash, unlock and expiry. A trigger rejects changes to content, identity, version, password and unlock time. |
| favorites, reviews, wedding_rsvps | Unique favorites, ratings subject to approval and invitation-scoped replies. |
| custom_requests, contact_messages | Customer change and deletion requests, custom briefs, contact intake and resolution records. |
| discount_codes, audit_logs, site_settings | Validated coupons, business configuration and administrative activity. |
| order_history, payment_evidence | Append-only order transitions and temporary private WebP screenshots. |
| request_limits, media_cleanup | Expiring counters and private object deletion queue. |

Application entities use UUID keys. Mutable entities have timestamp triggers. Event history records creation time and temporary evidence uses payment_id as its key. Template fields vary by experience, so the validated personalization payload is JSONB. Ownership, catalog, billing, access and media references stay relational. Media IDs are resolved to fresh URLs at read time. The seed covers CWL001–CWL015 and can update product display copy on conflict. Review it before applying to an existing catalog.

## Write and read boundaries

- Checkout locks the draft, compares its revision, validates the compiled version against the database and checks the full set of owned images. It creates a pending, unpaid order, item and frozen gift in one transaction. A locked draft cannot be edited or checked out again.
- Public reads require published catalog rows. Authenticated Supabase users may also read their own profile and favorites through auth.uid(). Every application table has RLS enabled. Other client access is denied by grants and policies. No API endpoint accepts role or payment changes from a customer's JSON.
- The server login inherits cwl_backend. It operates across profiles, so every private route also checks the session, role or scoped token on the server. It can assign the customer role only. Administrators must be provisioned separately by a trusted database operator after verifying the exact profile. The server can change delivery flags and tokens, with no rights to rewrite a purchased snapshot.
- The operations migration grants cwl_backend scoped financial, catalog and support access. Admin APIs check the current role before these operations. The application has no right to update the frozen order receipt, amount, owner or gift snapshot. A confirmed deletion request can remove the gift. See [order transitions](ORDER_WORKFLOW.md). Production never imports scripts/local.sql or scripts/local-grants.sql.
- The production migration creates three private storage buckets. No browser object policies are required. See [privacy and storage](PRIVACY_AND_STORAGE.md).

## Sanity checks

On a freshly seeded database the first query should return 15. The second should return no application tables.

```sql
select count(*) from public.template_versions v
join public.templates t on t.id = v.template_id
where v.published and t.published and v.version = 1;

select relname from pg_class
where relnamespace = 'public'::regnamespace and relkind = 'r'
and relname not in ('local_migrations','local_accounts') and not relrowsecurity;
```

The automated backend tests exercise anonymous, authenticated and backend permissions, revision conflicts, snapshot protection, guest access and cleanup on the isolated test cluster. Local auth.uid() returns null. Validate real JWT claim matching separately on Supabase.
