# Indexing

## Sitemap

`src/pages/sitemap.xml.ts` generates `/sitemap.xml` at build time. It lists:

- `/`
- `/about/`
- `/contact/`
- `/services/` and every service page
- `/areas/` and every area page
- `/gallery/`
- Category archives only when they contain at least two published projects
- Every published project page
- `/privacy/`
- `/terms/`

It deliberately excludes:

- `/quote/` (private, owner-only, `noindex`)
- `/404`
- Thin category archives with fewer than two published projects

It emits **no `<lastmod>`**. In a CI checkout, file modification times are reset and would falsely show the build date; search engines ignore a `lastmod` that does not track real content changes.

## Robots

`src/pages/robots.txt.ts` generates `/robots.txt` with:

- Search-engine crawlers allowed: Googlebot, Bingbot, DuckDuckBot, Slurp, Applebot, YandexBot, SeznamBot and the wildcard.
- AI crawlers allowed (see [geo-aeo.md](geo-aeo.md)).
- `Allow: /`
- A `Sitemap:` line pointing at the generated sitemap.

Do not add a static `public/robots.txt`; it would shadow the endpoint.

## noindex rules

| Page | Rule |
| --- | --- |
| `/quote/` | `noindex, follow` in the page, `X-Robots-Tag: noindex, nofollow` from the Function, excluded from the sitemap |
| `/404` | Not indexable, excluded from the sitemap |
| Unpublished project | `noindex` |
| Category with fewer than two published projects | `noindex` and excluded from the sitemap |
| `*.pages.dev` preview hosts | `X-Robots-Tag: noindex` via `public/_headers` |

`noindex` is **not** access control. The quote builder is protected by its Cloudflare Function, not by the tag.

## IndexNow

`scripts/indexnow.mjs` submits every sitemap URL to `https://api.indexnow.org/indexnow` using the key file in `public/`. The host comes from `site.config.mjs`.

```bash
npm run indexnow -- --dry-run   # inspect the payload first
npm run indexnow                # submit
```

IndexNow covers Bing, DuckDuckGo, Yandex and Seznam. It does **not** replace Google Search Console.

## Search consoles

- `BaseLayout.astro` includes a Bing Webmaster verification meta tag.
- Google Search Console setup is still an owner task: add the site, submit the sitemap, and create/claim the Google Business Profile for the Leicester business.
- Keep the business name, phone number and service areas consistent between the site, the Google Business Profile and social profiles.

## Redirects

`public/_redirects` preserves three legacy URLs with `301`s. Add a redirect rather than deleting a previously public URL.

Do not add a redirect for `/sitemap.xml`; it would shadow the generated page.

## Evidence rule

Never claim that a page is indexed, ranking or receiving traffic without evidence from Google Search Console, Bing Webmaster Tools or the owner. IndexNow submission is not proof of indexing.

## Related

- [seo-strategy.md](seo-strategy.md)
- [local-seo.md](local-seo.md)
- [geo-aeo.md](geo-aeo.md)
- [../roadmap.md](../roadmap.md)
