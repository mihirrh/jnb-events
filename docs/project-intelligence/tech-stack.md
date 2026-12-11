# Technology stack

All versions below were verified against `package.json`, `astro.config.mjs`, `wrangler.jsonc`, `.node-version` and the source tree. Update this file if they change.

## Core

| Area | Technology | Verified detail |
| --- | --- | --- |
| Framework | Astro | `^7.4.13` |
| Rendering | Static site generation | `output: 'static'`, no adapter, no SSR |
| Language | TypeScript | `^6.0.3`; checked with `astro check` |
| Styling | Tailwind CSS 4 | `^4.3.5` through `@tailwindcss/vite`, plus design-token CSS in `src/styles/global.css` |
| Runtime | Node.js | `>=22.23.4`; `.node-version` pins `22.23.4` |
| Package manager | npm | Scripts in `package.json` |

## Hosting and edge

| Area | Technology | Verified detail |
| --- | --- | --- |
| Hosting | Cloudflare Pages | Static output plus Pages Functions |
| Build output | `dist/` | `wrangler.jsonc`: `pages_build_output_dir: "dist"` |
| Functions compatibility | `nodejs_compat` | `compatibility_date: 2024-11-01` |
| Functions | `functions/quote/[[path]].ts`, `functions/api/enquiry.ts` | Password gate and enquiry email |

Cloudflare Pages auto-deploys on pushes to the production branch, including commits made by Pages CMS. A GitHub Actions workflow also runs the verification suite.

## Content

| Area | Technology | Verified detail |
| --- | --- | --- |
| CMS | Pages CMS | Configured by `.pages.yml`; edits commit to GitHub |
| Content storage | Markdown + YAML | `src/content/` |
| Content validation | Zod schemas | `src/content.config.ts` |
| Images | Astro image pipeline + Sharp | `sharp ^0.35.5`; build-time optimisation |
| Media | `src/assets/media/` | CMS-managed photos |

## Client-side and document features

| Area | Technology | Verified detail |
| --- | --- | --- |
| Quote PDF | PDFKit | `pdfkit ^0.21.0`, lazily imported in the browser only by `/quote/` |
| Fonts | Fontsource variable fonts | Bodoni Moda Variable (display) and Instrument Sans Variable (body), self-hosted, Latin subset |
| Motion | Native CSS/JS | No animation framework; reveals use opacity/transform, disabled under reduced motion |
| Instagram | Build-time fetch | `src/lib/instagram.ts`, optional `INSTAGRAM_ACCESS_TOKEN`, images re-encoded with Sharp |
| Contact form | Cloudflare Email Sending | `functions/api/enquiry.ts` |

## Development and verification

| Command | Purpose |
| --- | --- |
| `npm run dev` | Local dev server |
| `npm run build` | Static build into `dist/` |
| `npm run preview` | Serve the built site locally |
| `npm run check` | Astro/TypeScript/content type-check |
| `npm run validate:intelligence` | Validate the Git-backed knowledge base |
| `npm run validate:skills` | Validate the project Agent Skills library |
| `npm run verify` | Skill + knowledge-base validation, `check` and `seo:verify` |
| `npm run seo:verify` | Build, run the SEO/accessibility audit, then HTTP-check the built site |
| `npm run audit` | Post-build link/SEO/accessibility audit |
| `npm run check:layout` | Headless Chromium layout, overflow, tap-target and console checks |
| `npm run check:fallbacks` | JS-off and reduced-motion rendering checks |
| `npm run check:quote` | Drives the quote builder, package presets included, and validates the downloaded PDFs |
| `npm run indexnow` | Submit sitemap URLs to IndexNow |
| `npm run build:brand` | Regenerate brand assets from the supplied logo |
| `npm run images:generate` | Regenerate placeholder photography |

Playwright (`^1.65.1`) supports the layout, fallback and quote checks. Install its Chromium browser once with `npx playwright install chromium`.

## Deliberate non-dependencies

- No database.
- No server-side application framework or adapter.
- No analytics, advertising or tracking scripts.
- No paid APIs or services.
- No CSS framework beyond Tailwind and the design-token stylesheet.
- No client-side SPA framework.

## Related

- [architecture.md](architecture.md)
- [security.md](security.md)
- [`README.md`](../../README.md)
