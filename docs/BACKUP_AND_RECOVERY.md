# Backup and recovery

Free hosting requires an operator-owned backup routine. Read [Supabase backup coverage](https://supabase.com/docs/guides/platform/backups) and [CLI backup and restore](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore). Database dumps do not contain the uploaded photo bytes.

## Before migrations and at the approved backup interval

1. Identify the correct source project and commit. Record the migration ledger, PostgreSQL version, role membership, private bucket settings, auth configuration and email templates. Choose a protected, encrypted destination outside the application, cloud project and Git workspace.
2. Pause edits and payments in maintenance mode. Pause cleanup and coordinate any pending staff updates. Record row counts, open orders, latest history time and object counts. Restrict ongoing writes while taking the snapshot.
3. With the Supabase CLI, Docker and an authorized direct or session database connection, export roles, schema and data separately. In an isolated shell use an environment variable supplied by a secret manager. Do not paste passwords into command history. Run from the protected backup directory.

```sh
supabase db dump --db-url "$SOURCE_DB" -f roles.sql --role-only
supabase db dump --db-url "$SOURCE_DB" -f schema.sql
supabase db dump --db-url "$SOURCE_DB" -f data.sql --use-copy --data-only
```

4. Confirm the export includes all required application rows and identity mappings. Check provider-managed Auth and Storage exclusions against the current CLI. Securely export any missing required identity information using the supported provider procedure. Keep independent encrypted copies of signing material, configuration and necessary access credentials.
5. Copy private objects using an authorized Storage or S3 client into encrypted storage. Preserve bucket, exact path, size and digest for each file. Include queued objects that still exist. Validate the manifest, encrypt dumps and store a second protected copy. Resume only after checking the snapshot. Apply the approved retention and deletion schedule to backups too.

## Restore rehearsal and incident recovery

- Restore first into a clean, isolated target, with payment and outbound delivery off. Review role grants and provider-managed schemas. Follow the provider restore procedure for the exported version. Restore identity mappings, roles, schema and data with errors treated as fatal. Never replay seed data or run a reset over an existing service.
- Recreate private buckets and policies, upload the objects to their original paths and compare digests. Check actual object reads through the application. Match the release commit and apply only pending forward migrations. Revoke restored sessions, reconcile revoked links and deletion requests against later records and rotate any exposed keys.
- Check row counts, unpaid access denial, password and expiry checks, private image isolation, recorded payments, administrator restrictions and a fictional delivery. Reconcile transfers against independent account records before permitting new orders. Do not issue a second charge or delivery for a restored order.
- Record the recovery point, elapsed restore time and any missing changes. Switch the application only with owner approval and retain the previous protected copy until verified. No hosted restore was executed in development.
