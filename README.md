# ConnectWithLove

A digital gifting store with 15 interactive websites. Customers can preview a design, add photos and messages, order as guests or account holders, then share a delivered link or QR code. Staff review payments manually.

**Launch status** — Local checkout is simulated. No public site or verified payment account is connected. Start with the [test report](docs/FINAL_TEST_REPORT.md) and [launch checklist](docs/LAUNCH_CHECKLIST.md).

## Run it on your computer

1. Install Node.js 24 with npm and PostgreSQL server tools. In a terminal check `node --version`, `initdb --version` and `pg_ctl --version`. Open the repository folder.
2. Run the commands below. The launcher creates its own local database and private media folder. You do not need Supabase or an env file for this step.

```sh
npm ci
npm run dev
```

3. Open [localhost:3000](http://localhost:3000) and try the [catalog](http://localhost:3000/templates). Choose a design, select Customize, add a fictional name and a photo you can share, and preview the result. Save the guest order link before leaving the session.
4. To test a delivery, register a separate fictional account, verify the on-screen code and follow the [local admin instructions](docs/ADMIN_GUIDE.md). Submit a fictional transaction reference as the buyer. Review it as the operator and refresh the order to download the QR and greeting card. No money moves.
5. Stop Next with Ctrl+C. Use `node scripts/local.mjs stop` to stop the development database. See [local development](docs/LOCAL_DEVELOPMENT.md) for the isolated test database and all checks.

## Common tasks

| Goal | Where to start |
| --- | --- |
| Find every page and all 15 gift slugs | [Route map](docs/PROJECT_OVERVIEW.md) |
| Understand the code and database | [Architecture](docs/ARCHITECTURE.md) and [database model](docs/DATABASE.md) |
| Create or replace an experience | [Template guide](docs/ADDING_A_TEMPLATE.md), [sources](docs/TEMPLATE_SOURCES.md) and [asset licenses](docs/ASSET_LICENSES.md) |
| Connect hosted Auth, database and private media | [Supabase setup](docs/SUPABASE_SETUP.md) |
| Set up a private Netlify preview | [Deployment](docs/DEPLOYMENT.md) and [.env.example](.env.example) |
| Authorize the founder, edit prices or business details | [Administrator guide](docs/ADMIN_GUIDE.md), then Templates or Settings |
| Configure UPI and verify receipts | [Payment setup](docs/PAYMENT_SETUP.md) and [manual review](docs/PAYMENTS.md) |
| Manage orders, deliver links and regenerate QR codes | [Order workflow](docs/ORDER_WORKFLOW.md) and [support](docs/CUSTOMER_SUPPORT.md) |
| Monitor storage, expiry and cleanup | [Maintenance](docs/MAINTENANCE.md) and [privacy](docs/PRIVACY_AND_STORAGE.md) |
| Protect and recover data | [Security](docs/SECURITY.md) and [backups](docs/BACKUP_AND_RECOVERY.md) |

## Check a release

```sh
npx playwright install chromium firefox webkit
npm run lint
npm run typecheck
npm run test
npm run build
npm run test:e2e
npm audit
```

Run `npm run check:env` and `npm run check:ready` separately in the protected hosting environment. Missing external setup should block readiness. See [project status](docs/PROJECT_STATUS.md) for details.
