# Known issues and constraints

These are known defects, documentation traps and constraints. They are not necessarily bugs to fix immediately; verify against source before acting.

## Documentation drift

- `WEBSITE_OVERVIEW.md` is outdated. It claims Astro 5, vanilla CSS, a Cloudflare adapter, 7-day cookies, a `reviews.yaml`, static `public/robots.txt` and `public/llms.txt`, 8 services and 10 projects. The actual site uses Astro 7, Tailwind 4, no adapter, 12-hour cookies, generated endpoints, 11 services, 12 projects and an `areas` collection.
- `DEVELOPMENT.md`, `PRD.md` and `SOCIAL_AND_REVIEWS_SETUP.md` say the domain lives in `astro.config.mjs`. In reality `site.config.mjs` is the single source of truth.
- Older docs may use the wrong font names. The code uses Bodoni Moda + Instrument Sans.
- `README.md` is the operating guide and wins over older prose; the code wins over the README.
- `dist/` is gitignored and can be stale (for example, old Derby/Northampton/guides routes with no source). Never infer routes or coverage from it; run a build.

## Content and photography

- Many project images are generated placeholders. Their pages are public; replace the photos through Pages CMS as real event photography becomes available.
- No testimonials are published. The sample entry is `published: false`, so the homepage section hides itself. Do not invent reviews.
- Venue and capability statements on area pages still need owner confirmation.
- The Privacy page wording needs an owner read-through.

## Configuration and owner tasks

- The final domain is unconfirmed. `site.config.mjs` currently assumes `https://jnbevents.co.uk`.
- `QUOTE_PASSWORD` must be set in Cloudflare before `/quote/` is usable; until then the tool fails closed.
- `ENQUIRY_TO` defaults to `event.jnb@gmail.com` and should be verified in Cloudflare Email Routing.
- `INSTAGRAM_ACCESS_TOKEN` is optional; without it the Instagram section is hidden.
- A Cloudflare WAF rate-limiting rule on `/quote/*` is recommended but not configured.

## SEO

- SEO is explicitly experimental. Do not claim indexing, rankings or traffic improvements without evidence.
- Google Search Console and Bing Webmaster Tools still need owner setup and monitoring.
- Gallery category archives with fewer than two published projects are intentionally `noindex` and excluded from the sitemap.
- The sitemap omits `lastmod` deliberately.
- `llms.txt`, `robots.txt` and `sitemap.xml` are generated; static replacements would shadow them.
- `/cdn-cgi/l/email-protection` (404) is Cloudflare Email Address Obfuscation, not a site route; `robots.txt` disallows `/cdn-cgi/`. Do not add a page for it. The setting lives in the Cloudflare dashboard (owner-controlled), so the repo cannot disable the rewrite itself.
- Several gallery projects still use placeholder photography (for example `blush-civil-ceremony`, `evening-dancefloor-and-lighting`, `reception-in-sage-and-ivory`, `sparkler-exit-and-smoke`, `mehndi-celebration-decor`). Replace these with real event photographs through Pages CMS as they become available; do not invent project details in the meantime.

## Architecture and operations

- The site is static; there is no database or server-rendered application. Do not introduce one casually.
- The quote builder is the only authenticated surface. Its Cloudflare Function and cookie contract are security-critical.
- `PROJECT_CATEGORIES` in `src/lib/categories.ts` must stay in sync with both category lists in `.pages.yml`.
- Node 22.23.4 is required; the build and Playwright checks depend on it.
- Playwright checks require a one-time `npx playwright install chromium`.
- No analytics is installed by design, so measurement is external.

## Migration note

The repository previously used a local Agent Memory server. That integration was removed in December 2026. If you find stale references in older local branches or documentation, prefer the current source and [migration-manifest.md](migration-manifest.md).

## Related

- [roadmap.md](roadmap.md)
- [maintenance.md](maintenance.md)
- [security.md](security.md)
