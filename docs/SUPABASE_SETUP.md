# Supabase production setup

Use a dedicated free Supabase project and a server capable of running Next.js on Node 24. No hosted credentials, project or billing are provisioned by this repository. Validate on a nonproduction instance with fictional records first.

## Database and storage

1. Check the target project, existing roles, buckets and migration history. Back up existing data before any schema change. Apply only pending [migrations](../supabase/migrations) in filename order with a privileged migration connection. Record applied versions. Review and apply [seed.sql](../supabase/seed.sql) for the initial 15 products. Never reset a live project or run the local SQL scripts there.
2. Provision a separate login in a secure administrator session. For a new project use `create role cwl_app login inherit nosuperuser nocreatedb nocreaterole nobypassrls;` followed by `grant cwl_backend to cwl_app;`. Set a random password privately, for example via psql's interactive `\password cwl_app`. Only this server login should inherit cwl_backend. Do not reuse a migration account for requests.
3. Use the [PostgreSQL connection details](https://supabase.com/docs/guides/database/connecting-to-postgres) for this login. Direct or session pooler connections work with the application's small pg pool. Use the provider's required username format and percent-encode password characters. Keep TLS verification enabled. Check [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security) and [private buckets](https://supabase.com/docs/guides/storage/buckets/fundamentals). Remove any unrelated broad storage policies that could expose gift objects after reviewing their scope. Verify that anonymous and authenticated clients cannot list, read or write private objects.
4. Enable email and password authentication and require email confirmation. Set Site URL to the application origin. Include `{{ .Token }}` in both the confirmation and password recovery [email templates](https://supabase.com/docs/guides/auth/auth-email-templates). Users enter the emailed code at /auth. The server calls [verifyOtp](https://supabase.com/docs/reference/javascript/auth-verifyotp) for signup and recovery. Verify delivery and provider limits with authorized test addresses before release.

## Server environment

Use [.env.example](../.env.example) as the checklist. Keep production secrets in protected runtime variables. Only the optional contact email belongs in a public variable.

| Variable | Value |
| --- | --- |
| CWL_MODE | production |
| CWL_ORIGIN | Exact canonical HTTPS origin, no path or trailing slash |
| SUPABASE_URL | HTTPS project URL |
| SUPABASE_PUBLISHABLE_KEY | Project publishable key for server-side Auth requests |
| SUPABASE_SECRET_KEY | Server-only secret for private Storage |
| DATABASE_URL | PostgreSQL connection URI for cwl_app without query parameters |
| DATABASE_CA | Optional trusted PEM from the project, with line breaks or literal \n separators |
| CWL_SIGNING_KEY | Independent random secret for private media and gift access |
| CWL_CLEANUP_KEY | Separate random secret for the cleanup endpoint |

Generate each application secret independently, for example with `openssl rand -hex 32` in a private terminal. Keep signing material stable across instances. Never expose the local launcher's variables in production.

Run `npm ci`, `npm run check:env`, `npm run build` and `npm start`. The validator reads process settings and optionally .env.local. It checks configuration shape only. Missing configuration blocks backend requests. Do not run the dev launcher on a host.

## Hosted acceptance checks

- Confirm all 15 products. Verify registration, both email codes, login, logout and session invalidation on reset. Check profile ownership with two different users and direct RLS checks using real Supabase sessions.
- Upload a fictional test photo, check the stored WebP privately, reject a second user's signed image request, delete the photo and verify removal in Storage.
- Check unpaid orders, the inability to use the development simulation in production, origin enforcement and no caching of private responses. The reverse proxy must preserve Origin and Content-Length and overwrite untrusted client IP headers. The request limiter uses x-nf-client-connection-ip or a shared fallback counter.
- Configure a protected periodic call as described in [privacy and storage](PRIVACY_AND_STORAGE.md). Confirm expiry and queue drainage. Redact private paths, cookies and request bodies from telemetry.
- Follow the [founder bootstrap](ADMIN_GUIDE.md) and [manual UPI checklist](PAYMENTS.md). Server and stored business switches must both be enabled with matching verified payee information. The environment validator checks syntax and presence only. The order history trigger and payment evidence permissions require the Phase 4 migration.
