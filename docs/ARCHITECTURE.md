# Architecture

- src/app/layout.tsx owns navigation and footer. The homepage composes marketing sections. [page] handles the named one-segment pages with a whitelist. The templates, categories and demo directories resolve slugs and reject unknown entries.
- src/config/site.ts holds contact, founder, navigation, pricing, local demo flag and occasions. src/data/products.ts expands a typed catalog into active products. IDs currently follow insertion order for newest sorting. Preserve slugs for wishlists.
- Market uses URL parameters q, occasion, price (inclusive cap), type and sort. Search input state responds immediately while Next updates URL state. The cwl-favorites localStorage key stores comma-separated slugs.
- Gift previews use CSS, Motion and a short original Web Audio melody. Form validates with React Hook Form and Zod. Object URLs stay in the browser and are revoked when replaced or unmounted. Email drafts require a local mail handler.
- Tailwind and globals.css share layout styles. Fonts are bundled locally through Fontsource. The adapted shadcn/ui input uses the included MIT notice. Sheet uses Radix Dialog for focus and dismissal.
- For Supabase, replace the catalog read with a server-side query mapping rows to Product, including creation timestamps. Pass serializable records to interactive components. Establish access policies and private storage before accepting real photos. Never ship privileged keys to the client.
- For Netlify, retain the Next runtime for dynamic pages and image optimization. Use Node 24, npm ci and npm run build. Configure public variables at build time. No static export or deployment is configured.
