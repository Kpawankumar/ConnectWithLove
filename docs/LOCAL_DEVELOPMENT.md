# Local development

Use Node 24, npm and a PostgreSQL installation with `initdb` and `pg_ctl` on PATH. Tested on Windows with PostgreSQL 18. Run as the current user. No Docker, Supabase credentials or external storage are needed.

```sh
npm ci
npm run local:setup
npm run dev
```

Open [localhost](http://localhost:3000) using that exact origin. The dev command also runs setup. It initializes its own SCRAM-protected loopback database, applies missing files in a single transaction and launches Next. It does not connect to the normal PostgreSQL service. Keep ports 3000 and 55438 free. The local launcher supplies its own settings. Leave production secrets out of the local workspace.

## Try a delivery

1. Open [the editor](http://localhost:3000/customize/secret-letter) and fill in a name. Wait for Saved, reload or resume from My account → Drafts. A newer save in another tab produces a conflict. Reload to recover the stored revision.
2. Choose photos and approve each crop. Review sample content before ordering. Use the Privacy step to set a password and a scheduled opening in India time. Use Save draft or Preview gift to commit a new password.
3. Continue through checkout and save the guest order URL before signing in, clearing cookies or ending a session. Guest draft and favorite transfers exclude previous orders. Submit a fictional unique alphanumeric transaction reference in the local simulation.
4. In a separate browser, follow [local admin setup](ADMIN_GUIDE.md). Review the simulated receipt in /admin/payments and approve it. Return to the original order, refresh and download a QR or greeting card. Open the recipient URL in a private window. Localhost links are intended for this machine. No money or message is sent.
5. Try [registration](http://localhost:3000/auth) with a fictional email and a unique test password. Development shows the one-time email code on screen. Codes expire in 15 minutes. Treat all local accounts as demonstration data. Never expose this mode to a network.

## Data and checks

The launcher's private directory is `~/.connectwithlove/dev` (on Windows, under your home directory). It contains the database cluster, log, generated local.key and media. Protect this folder. Keep its original PostgreSQL major version or perform a supported upgrade. Do not delete the key or check it in. Stop Next with Ctrl+C. Stop the development database separately with `node scripts/local.mjs stop`.

```sh
npm run lint
npm run typecheck
npm run build
npx playwright install chromium firefox webkit
npm run test
npm run test:e2e
npm audit
```

The unit suite uses Node's built-in test runner. Playwright covers local workflows in Chromium plus installed Firefox and WebKit smoke tests. To run the complete gift and store suite on the additional engines, run each of these commands separately.

```sh
npx playwright test tests/gifts.spec.ts tests/store.spec.ts --browser=firefox
npx playwright test tests/gifts.spec.ts tests/store.spec.ts --browser=webkit
```

Playwright runs the optimized app on localhost:3101 in explicit local mode. It uses `~/.connectwithlove/test` and loopback port 55439. The test data persists independently. To stop its PostgreSQL process use `pg_ctl -D "$HOME/.connectwithlove/test/pg" -m fast -w stop`. Never point these tests at a hosted database. The tests create accounts, simulate orders and exercise expiry cleanup.

For a hosted configuration see [Supabase setup](SUPABASE_SETUP.md). The normal production start command does not launch local services.
