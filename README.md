# ConnectWithLove

A mobile-first digital gift shop built with Next.js App Router, React and strict TypeScript. Local development runs against PostgreSQL with demo email verification. Production uses Supabase Auth, PostgreSQL and private Storage. Real payments and deployment are pending.

## Run locally

Use Node 24, npm and PostgreSQL with initdb and pg_ctl on PATH. See [local setup](docs/LOCAL_DEVELOPMENT.md) and [Supabase configuration](docs/SUPABASE_SETUP.md). Run `npm ci`, then `npm run dev`. Open [localhost](http://localhost:3000). The optional `NEXT_PUBLIC_CONTACT_EMAIL` override goes in .env.local. Restart the server after changing it.

Try the phone, browse /templates, heart a design and open /wishlist. Open a design, choose Customize, enter a name and note, select local photos, then preview and edit. All 15 gifts support live demos. See [adding a template](docs/ADDING_A_TEMPLATE.md), [sources](docs/TEMPLATE_SOURCES.md) and [licenses](docs/ASSET_LICENSES.md). The editor autosaves. Resume under My account, register at /auth or check out as a guest. Save the private order URL. In local mode use My account → Orders to simulate payment and try the gift link. Contact forms prepare mailto links. Only the visitor can send email.

## Verify

Run `npm run typecheck`, `npm run lint`, `npm run build`, `npx playwright install chromium` and `npm test`. Tests start the production build on port 3101. They use a separate local database. Use `npm run check:env` before starting a configured production runtime with `npm start`.

See [status](docs/PROJECT_STATUS.md), [architecture](docs/ARCHITECTURE.md), [roadmap](docs/ROADMAP.md) and [illustration prompts](docs/ARTWORK.md).
