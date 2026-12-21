<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## ConnectWithLove project conventions

- Preserve Phase 1 boundaries and user work. Read docs/PROJECT_STATUS.md and docs/ROADMAP.md before extending features.
- Use npm, strict TypeScript and App Router. Keep route data on the server where practical. Limit client components to interaction and browser APIs. Maintain src/config/site.ts and src/data/products.ts as the sources of truth.
- Keep the typography-only wordmark, rose and warm white palette, Playfair Display, Plus Jakarta Sans and occasional Caveat accents. Check mobile first, keyboard access, contrast and reduced motion.
- Use original assets or commercially compatible licenses with required attribution. Preserve license notices. No fabricated social proof, private phone numbers or unsupported commercial promises.
- Keep the project zero cost. No billing, public deployment, real payments or third-party uploads without authorization. Never put secrets in public variables.
- Follow existing Prettier formatting and keep diffs scoped. Run typecheck, lint, build and Playwright at 360, 390, 768 and 1440 pixels. Update project status with actual outcomes.
