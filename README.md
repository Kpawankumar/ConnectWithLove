# ConnectWithLove

A mobile-first digital gift shop built with Next.js App Router, React and strict TypeScript. This is a local preview. No accounts, credentials or paid services are required.

## Run locally

Use Node 24 and npm. Run `npm ci`, then `npm run dev`. Open [localhost](http://localhost:3000). The optional `NEXT_PUBLIC_CONTACT_EMAIL` override goes in .env.local. Restart the server after changing it.

Try the phone, browse /templates, heart a design and open /wishlist. Open a design, choose Customize, enter a name and note, select local photos, then preview and edit. All 15 gifts support live demos. See [adding a template](docs/ADDING_A_TEMPLATE.md), [sources](docs/TEMPLATE_SOURCES.md) and [licenses](docs/ASSET_LICENSES.md). Leaving discards your draft. Contact forms prepare mailto links. Only the visitor can send email.

## Verify

Run `npm run typecheck`, `npm run lint`, `npm run build`, `npx playwright install chromium` and `npm test`. Tests start the production build on port 3101. Use `npm start` for a manual production preview on port 3000 after stopping the development server.

See [status](docs/PROJECT_STATUS.md), [architecture](docs/ARCHITECTURE.md), [roadmap](docs/ROADMAP.md) and [illustration prompts](docs/ARTWORK.md).
